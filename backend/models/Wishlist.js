const mongoose = require("mongoose");

// Preserves the existing "Wishlist" collection.
const wishlistSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    items: [
      {
        id: {
          type: String,
          required: true
        }
      }
    ]
  },
  {
    timestamps: true,
    collection: "wishlists"
  }
);

wishlistSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.models.Wishlist || mongoose.model("Wishlist", wishlistSchema);
