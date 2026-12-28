/**
 * Idempotent catalog seeder for Jnapika.
 * Parses existing categories and products from frontend/src/data/mockData.js,
 * cleans duplicate legacy IDs (prod-45..47) and string prices ("Each card 10/-"),
 * and copies local image assets into backend/uploads/seed/ so URLs work live.
 *
 * Usage:
 *   node scripts/seedCatalog.js
 */
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const { env } = require("../config/env");
const Category = require("../models/Category");
const Product = require("../models/Product");
const StoreSetting = require("../models/StoreSetting");

const FRONTEND_SRC = path.resolve(__dirname, "..", "..", "frontend", "src");
const MOCK_DATA_PATH = path.join(FRONTEND_SRC, "data", "mockData.js");
const SEED_UPLOAD_DIR = path.join(env.UPLOAD_DIR, "seed");

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyAssetToSeed(relativeImportPath) {
  if (!relativeImportPath || /^https?:\/\//.test(relativeImportPath)) {
    return relativeImportPath || "";
  }
  const sourcePath = path.resolve(path.dirname(MOCK_DATA_PATH), relativeImportPath);
  if (!fs.existsSync(sourcePath)) {
    return "";
  }
  ensureDir(SEED_UPLOAD_DIR);
  const relFromAssets = path.relative(path.join(FRONTEND_SRC, "assets"), sourcePath);
  const safeName = relFromAssets.replace(/[\\/]/g, "_");
  const destPath = path.join(SEED_UPLOAD_DIR, safeName);
  if (!fs.existsSync(destPath)) {
    fs.copyFileSync(sourcePath, destPath);
  }
  return `/uploads/seed/${safeName}`;
}

function parseImports(source) {
  const map = new Map();
  const importRegex = /import\s+([A-Za-z0-9_]+)\s+from\s+['"]([^'"]+)['"]\s*;?/g;
  let m;
  while ((m = importRegex.exec(source)) !== null) {
    map.set(m[1], m[2]);
  }
  return map;
}

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractArrayLiteral(source, exportName) {
  const marker = `export const ${exportName}`;
  const startIdx = source.indexOf(marker);
  if (startIdx === -1) return null;
  const bracketStart = source.indexOf("[", startIdx);
  if (bracketStart === -1) return null;

  let depth = 0;
  let inString = null;
  for (let i = bracketStart; i < source.length; i++) {
    const ch = source[i];
    const prev = source[i - 1];
    if (inString) {
      if (ch === inString && prev !== "\\") inString = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      inString = ch;
      continue;
    }
    if (ch === "[") depth++;
    if (ch === "]") {
      depth--;
      if (depth === 0) {
        return source.slice(bracketStart, i + 1);
      }
    }
  }
  return null;
}

function parsePriceField(rawPrice) {
  if (typeof rawPrice === "number" && Number.isFinite(rawPrice)) {
    return { price: rawPrice, priceNote: "" };
  }
  const str = String(rawPrice || "").trim();
  const match = str.match(/\d+(\.\d+)?/);
  return {
    price: match ? Number(match[0]) : 99,
    priceNote: /each/i.test(str) ? "Per card" : str.replace(/\d+(\.\d+)?\/?-?/, "").trim()
  };
}

async function seed() {
  if (!fs.existsSync(MOCK_DATA_PATH)) {
    throw new Error(`mockData.js not found at ${MOCK_DATA_PATH}`);
  }

  await connectDB();

  const source = fs.readFileSync(MOCK_DATA_PATH, "utf8");
  const imports = parseImports(source);

  // Build image resolver map pointing to /uploads/seed/...
  const assetUrls = {};
  for (const [varName, relPath] of imports.entries()) {
    assetUrls[varName] = copyAssetToSeed(relPath);
  }

  const evalWithAssets = (arrayCode) => {
    const keys = Object.keys(assetUrls);
    const values = Object.values(assetUrls);
    // Safe local build-time script parsing the repo's own static mockData.js
    // eslint-disable-next-line no-new-func
    return new Function(...keys, `return (${arrayCode});`)(...values);
  };

  const rawCategories = evalWithAssets(extractArrayLiteral(source, "CATEGORIES"));
  const rawProducts = evalWithAssets(extractArrayLiteral(source, "PRODUCTS")).filter(Boolean);

  console.log(`[seed] Parsed ${rawCategories.length} categories and ${rawProducts.length} products.`);

  // 1. Seed Categories (skip pseudo-category 'all')
  const categoryMap = new Map();
  let orderIdx = 0;
  for (const cat of rawCategories) {
    if (!cat || cat.id === "all") continue;
    orderIdx += 1;
    const saved = await Category.findOneAndUpdate(
      { slug: cat.id.toLowerCase() },
      {
        $setOnInsert: {
          slug: cat.id.toLowerCase(),
          name: cat.name,
          description: cat.description || "",
          image: cat.image || "",
          badge: cat.badge || "",
          icon: cat.icon || "Sparkles",
          sortOrder: orderIdx,
          isActive: true
        }
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    categoryMap.set(saved.slug, saved._id);
  }

  // Ensure hidden/extra categories referenced by products exist too
  const extraCategories = [
    { slug: "photoframe", name: "Photo Frames", badge: "Custom", description: "Personalized wooden & LED photo frames" },
    { slug: "photocards", name: "Photo Cards", badge: "Popular", description: "Polaroid mini cards & accordion memory cards" }
  ];
  for (const extra of extraCategories) {
    if (!categoryMap.has(extra.slug)) {
      orderIdx += 1;
      const saved = await Category.findOneAndUpdate(
        { slug: extra.slug },
        { $setOnInsert: { ...extra, sortOrder: orderIdx, isActive: true } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
      categoryMap.set(saved.slug, saved._id);
    }
  }

  // 2. Seed Products (deduplicating legacy IDs like prod-45..47)
  const seenIds = new Set();
  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < rawProducts.length; i++) {
    const p = rawProducts[i];
    if (!p || !p.name) continue;

    let legacyId = String(p.id || `prod-${i + 1}`).trim();
    if (seenIds.has(legacyId)) {
      legacyId = `${legacyId}-${slugify(p.category || "item")}`;
    }
    seenIds.add(legacyId);

    const existing = await Product.findOne({ legacyId });
    if (existing) {
      skipped += 1;
      continue;
    }

    const { price, priceNote } = parsePriceField(p.price);
    const categorySlug = String(p.category || "personalized").toLowerCase();
    const imgUrl = p.image || "";

    await Product.create({
      legacyId,
      name: String(p.name).trim(),
      slug: `${slugify(p.name)}-${legacyId.toLowerCase()}`,
      category: categoryMap.get(categorySlug) || null,
      categorySlug,
      price,
      originalPrice: typeof p.originalPrice === "number" ? p.originalPrice : null,
      discountPrice: null,
      priceNote,
      description: p.description || "",
      material: p.material || "",
      deliveryTime: p.deliveryTime || "24-48 Hours",
      image: imgUrl,
      images: imgUrl ? [imgUrl] : [],
      availableColors: Array.isArray(p.availableColors) ? p.availableColors : [],
      stockQuantity: 50,
      isAvailable: true,
      isFeatured: Boolean(p.isBestseller),
      isBestseller: Boolean(p.isBestseller),
      isNewProduct: Boolean(p.isNew),
      isPersonalized: Boolean(p.isPersonalized),
      offerBadge: p.offerBadge || "",
      rating: typeof p.rating === "number" ? p.rating : 5.0,
      reviewsCount: typeof p.reviewsCount === "number" ? p.reviewsCount : 0
    });
    inserted += 1;
  }

  // 3. Ensure default store settings document exists
  await StoreSetting.findOneAndUpdate(
    { singletonKey: "jnapika_settings" },
    { $setOnInsert: { singletonKey: "jnapika_settings" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  console.log(`[seed] Done! Categories: ${categoryMap.size}, Products inserted: ${inserted}, skipped existing: ${skipped}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("[seed] Failed:", err.message);
  mongoose.disconnect().finally(() => process.exit(1));
});
