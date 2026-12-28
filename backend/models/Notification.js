const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipientType: {
      type: String,
      enum: ["admin", "customer"],
      required: true
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    recipientEmail: {
      type: String,
      default: "",
      lowercase: true,
      trim: true
    },
    orderRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null
    },
    orderId: {
      type: String,
      default: "",
      trim: true
    },
    type: {
      type: String,
      enum: ["new_order", "status_update", "payment_update", "low_stock", "system"],
      default: "system"
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false
    },
    readAt: {
      type: Date,
      default: null
    },
    emailDelivery: {
      attempted: { type: Boolean, default: false },
      sent: { type: Boolean, default: false },
      reason: { type: String, default: "" },
      sentAt: { type: Date, default: null }
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({ recipientType: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientEmail: 1, createdAt: -1 });
notificationSchema.index({ orderId: 1 });

module.exports =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
