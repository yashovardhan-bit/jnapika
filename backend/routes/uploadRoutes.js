const express = require("express");
const { requireAdmin } = require("../middleware/auth");
const { uploadImage } = require("../middleware/upload");
const { env } = require("../config/env");

const router = express.Router();

function buildPublicUrl(req, filename) {
  const relativePath = `/uploads/${filename}`;
  if (env.PUBLIC_BASE_URL) {
    return `${env.PUBLIC_BASE_URL.replace(/\/$/, "")}${relativePath}`;
  }
  const proto = req.headers["x-forwarded-proto"] || req.protocol;
  const host = req.get("host");
  return `${proto}://${host}${relativePath}`;
}

// POST /api/uploads/image — Admin single image upload
router.post("/image", requireAdmin, uploadImage.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image file provided. Use form-data field 'image'."
    });
  }

  return res.status(201).json({
    success: true,
    message: "Image uploaded successfully.",
    file: {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
      path: `/uploads/${req.file.filename}`,
      url: buildPublicUrl(req, req.file.filename)
    }
  });
});

// POST /api/uploads/images — Admin multiple image uploads (max 5)
router.post("/images", requireAdmin, uploadImage.array("images", 5), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: "No image files provided."
    });
  }

  const files = req.files.map((file) => ({
    filename: file.filename,
    size: file.size,
    mimetype: file.mimetype,
    path: `/uploads/${file.filename}`,
    url: buildPublicUrl(req, file.filename)
  }));

  return res.status(201).json({
    success: true,
    message: `${files.length} image(s) uploaded successfully.`,
    files
  });
});

module.exports = router;
