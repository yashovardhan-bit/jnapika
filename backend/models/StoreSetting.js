const mongoose = require("mongoose");

const storeSettingSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: "jnapika_settings"
    },
    storeName: {
      type: String,
      default: "Jnapika"
    },
    tagline: {
      type: String,
      default: "Turning love and memories into beautiful, handmade keepsakes"
    },
    ownerPhone: {
      type: String,
      default: "+91 98765 43210"
    },
    ownerWhatsApp: {
      type: String,
      default: "919876543210"
    },
    ownerEmail: {
      type: String,
      default: "orders@jnapika.com"
    },
    pickupAddress: {
      type: String,
      default: "Campus Student Center, Block B, Room 104"
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0
    },
    freeDeliveryThreshold: {
      type: Number,
      default: 0,
      min: 0
    },
    enableEmailNotifications: {
      type: Boolean,
      default: true
    },
    enableGoogleSheetsSync: {
      type: Boolean,
      default: true
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0
    },
    orderConfirmationMessage: {
      type: String,
      default: "Thank you for ordering from Jnapika! You can track your handcrafted gift anytime using your tracking link."
    }
  },
  {
    timestamps: true
  }
);

storeSettingSchema.index({ singletonKey: 1 }, { unique: true });

module.exports =
  mongoose.models.StoreSetting || mongoose.model("StoreSetting", storeSettingSchema);
