const mongoose = require("mongoose");

// Preserves the existing "CartItems" collection.
const cartSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    cartItems: [
      {
        id: String,
        name: String,
        price: Number,
        image: String,
        selectedColor: String,
        customNotes: String,
        quantity: {
          type: Number,
          default: 1,
          min: 1
        }
      }
    ]
  },
  {
    timestamps: true,
    collection: "cartitems"
  }
);

cartSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.models.CartItems || mongoose.model("CartItems", cartSchema);
