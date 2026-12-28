const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    legacyId: {
      type: String,
      trim: true,
      index: true,
      sparse: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },
    categorySlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    originalPrice: {
      type: Number,
      default: null,
      min: 0
    },
    discountPrice: {
      type: Number,
      default: null,
      min: 0
    },
    priceNote: {
      type: String,
      default: "",
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    material: {
      type: String,
      default: "",
      trim: true
    },
    deliveryTime: {
      type: String,
      default: "24-48 Hours",
      trim: true
    },
    image: {
      type: String,
      default: ""
    },
    images: {
      type: [String],
      default: []
    },
    availableColors: {
      type: [String],
      default: []
    },
    stockQuantity: {
      type: Number,
      default: 50,
      min: 0
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    isBestseller: {
      type: Boolean,
      default: false
    },
    isNewProduct: {
      type: Boolean,
      default: false
    },
    isPersonalized: {
      type: Boolean,
      default: false
    },
    offerBadge: {
      type: String,
      default: "",
      trim: true
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 0,
      max: 5
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ categorySlug: 1, isAvailable: 1 });
productSchema.index({ isFeatured: 1, isAvailable: 1 });
productSchema.index({ name: "text", description: "text", categorySlug: "text" });
productSchema.index({ createdAt: -1 });

// Expose effective selling price helper & clean storefront JSON fields
productSchema.virtual("effectivePrice").get(function () {
  if (
    typeof this.discountPrice === "number" &&
    this.discountPrice >= 0 &&
    this.discountPrice < this.price
  ) {
    return this.discountPrice;
  }
  return this.price;
});

productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
