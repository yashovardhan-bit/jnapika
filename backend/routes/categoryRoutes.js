const express = require("express");
const { z } = require("zod");
const Category = require("../models/Category");
const Product = require("../models/Product");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const categorySchema = z.object({
  name: z.string().min(2).max(80).trim(),
  slug: z.string().min(2).max(80).trim().optional(),
  description: z.string().max(400).optional(),
  image: z.string().max(600).optional(),
  badge: z.string().max(40).optional(),
  icon: z.string().max(40).optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional()
});

// GET /api/categories — Public list of categories
router.get("/", async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();

    // Attach product counts
    const counts = await Product.aggregate([
      { $match: includeInactive ? {} : { isAvailable: true } },
      { $group: { _id: "$categorySlug", count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    const data = categories.map((cat) => ({
      ...cat,
      id: cat.slug,
      productCount: countMap.get(cat.slug) || 0
    }));

    return res.status(200).json({ success: true, categories: data });
  } catch (err) {
    return next(err);
  }
});

// POST /api/categories — Admin create category
router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid category data."
      });
    }

    const slug = slugify(parsed.data.slug || parsed.data.name);
    if (!slug) {
      return res.status(400).json({ success: false, message: "Valid category name/slug required." });
    }

    const existing = await Category.findOne({ slug });
    if (existing) {
      return res.status(409).json({ success: false, message: "A category with this slug already exists." });
    }

    const category = await Category.create({
      ...parsed.data,
      slug
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      category: { ...category.toObject(), id: category.slug }
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/categories/:id — Admin update category
router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const parsed = categorySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid category data."
      });
    }

    const updates = { ...parsed.data };
    if (updates.slug) updates.slug = slugify(updates.slug);

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      category: { ...category.toObject(), id: category.slug }
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/categories/:id — Admin delete category
router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found." });
    }

    const attachedProducts = await Product.countDocuments({ categorySlug: category.slug });
    if (attachedProducts > 0 && req.query.force !== "true") {
      return res.status(409).json({
        success: false,
        message: `Cannot delete category with ${attachedProducts} assigned product(s). Reassign or remove them first.`
      });
    }

    await category.deleteOne();
    return res.status(200).json({
      success: true,
      message: "Category deleted successfully."
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
