const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Product = require("../models/Product");
const Category = require("../models/Category");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const productBodySchema = z.object({
  name: z.string().min(2, "Product name is required").max(160).trim(),
  categorySlug: z.string().min(1, "Category is required").trim().toLowerCase(),
  price: z.coerce.number().min(0, "Price must be non-negative"),
  originalPrice: z.coerce.number().min(0).nullable().optional(),
  discountPrice: z.coerce.number().min(0).nullable().optional(),
  priceNote: z.string().max(80).optional(),
  description: z.string().max(2000).optional(),
  material: z.string().max(300).optional(),
  deliveryTime: z.string().max(100).optional(),
  image: z.string().max(1000).optional(),
  images: z.array(z.string().max(1000)).optional(),
  availableColors: z.array(z.string().max(60)).optional(),
  stockQuantity: z.coerce.number().int().min(0).default(50),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  isNewProduct: z.boolean().optional(),
  isPersonalized: z.boolean().optional(),
  offerBadge: z.string().max(60).optional(),
  legacyId: z.string().max(80).optional()
});

function formatProduct(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject({ virtuals: true }) : { ...doc };
  const effectivePrice =
    typeof obj.discountPrice === "number" && obj.discountPrice >= 0 && obj.discountPrice < obj.price
      ? obj.discountPrice
      : obj.price;
  const displayOriginalPrice =
    typeof obj.discountPrice === "number" && obj.discountPrice >= 0 && obj.discountPrice < obj.price
      ? obj.price
      : obj.originalPrice || null;

  return {
    ...obj,
    id: obj.legacyId || String(obj._id),
    _id: String(obj._id),
    category: obj.categorySlug,
    effectivePrice,
    displayOriginalPrice
  };
}

// GET /api/products — Public product catalog with search, category, featured & availability filters
router.get("/", async (req, res, next) => {
  try {
    const {
      category,
      search,
      featured,
      available,
      includeUnavailable,
      page = 1,
      limit = 200,
      sort = "newest"
    } = req.query;

    const filter = {};
    if (includeUnavailable !== "true" && available !== "all") {
      filter.isAvailable = available === "false" ? false : true;
    }

    if (category && category !== "all") {
      filter.categorySlug = String(category).toLowerCase().trim();
    }

    if (featured === "true") {
      filter.isFeatured = true;
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [{ name: rx }, { description: rx }, { categorySlug: rx }, { material: rx }];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 }
    };
    const sortSpec = sortMap[sort] || sortMap.newest;

    const safeLimit = Math.min(Math.max(Number(limit) || 200, 1), 500);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortSpec).skip(skip).limit(safeLimit),
      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      products: products.map(formatProduct),
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        pages: Math.ceil(total / safeLimit)
      }
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/products/:idOrSlug — Single product details
router.get("/:idOrSlug", async (req, res, next) => {
  try {
    const param = String(req.params.idOrSlug).trim();
    let product = null;
    if (mongoose.Types.ObjectId.isValid(param)) {
      product = await Product.findById(param);
    }
    if (!product) {
      product = await Product.findOne({ $or: [{ slug: param.toLowerCase() }, { legacyId: param }] });
    }
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    return res.status(200).json({ success: true, product: formatProduct(product) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/products — Admin create product
router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const parsed = productBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid product data."
      });
    }

    const data = parsed.data;
    if (
      typeof data.discountPrice === "number" &&
      data.discountPrice >= data.price &&
      data.price > 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be lower than the regular price."
      });
    }

    const categoryDoc = await Category.findOne({ slug: data.categorySlug });
    const baseSlug = slugify(data.name) || "gift";
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

    const images = Array.isArray(data.images) && data.images.length
      ? data.images.filter(Boolean)
      : data.image
      ? [data.image]
      : [];

    const primaryImage = data.image || images[0] || "";

    const product = await Product.create({
      ...data,
      slug: uniqueSlug,
      category: categoryDoc ? categoryDoc._id : null,
      image: primaryImage,
      images,
      isAvailable: data.isAvailable !== undefined ? data.isAvailable : true,
      isFeatured: Boolean(data.isFeatured)
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully!",
      product: formatProduct(product)
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/products/:id — Admin update product
router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const parsed = productBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid product data."
      });
    }

    const existing = await Product.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const updates = { ...parsed.data };
    const nextPrice = updates.price !== undefined ? updates.price : existing.price;
    const nextDiscount =
      updates.discountPrice !== undefined ? updates.discountPrice : existing.discountPrice;

    if (typeof nextDiscount === "number" && nextDiscount >= nextPrice && nextPrice > 0) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be lower than the regular price."
      });
    }

    if (updates.categorySlug) {
      const catDoc = await Category.findOne({ slug: updates.categorySlug });
      updates.category = catDoc ? catDoc._id : null;
    }

    if (updates.image !== undefined && !updates.images) {
      updates.images = updates.image ? [updates.image] : [];
    } else if (updates.images && updates.image === undefined) {
      updates.image = updates.images[0] || "";
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Product updated successfully!",
      product: formatProduct(updated)
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/products/:id — Admin delete product
router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }
    return res.status(200).json({
      success: true,
      message: "Product deleted successfully."
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
