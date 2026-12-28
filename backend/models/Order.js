const mongoose = require("mongoose");
const {
  ORDER_STATUSES,
  ORDER_STATUS_LIST,
  PAYMENT_STATUSES,
  PAYMENT_METHODS
} = require("../constants/orderStatus");

const orderItemSchema = new mongoose.Schema(
  {
    productRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null
    },
    productLegacyId: {
      type: String,
      default: ""
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    image: {
      type: String,
      default: ""
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    selectedColor: {
      type: String,
      default: "Default",
      trim: true
    },
    customNotes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUS_LIST,
      required: true
    },
    message: {
      type: String,
      default: ""
    },
    note: {
      type: String,
      default: ""
    },
    updatedByType: {
      type: String,
      enum: ["system", "admin", "customer"],
      default: "system"
    },
    updatedById: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    updatedByName: {
      type: String,
      default: "System"
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    // Stored as SHA-256 hash; raw token is only returned once at order creation
    trackingTokenHash: {
      type: String,
      required: true,
      select: false
    },
    idempotencyKey: {
      type: String,
      default: null,
      trim: true
    },
    customerRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      default: null
    },
    customerName: {
      type: String,
      required: true,
      trim: true
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true
    },
    customerEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true
    },
    customNotes: {
      type: String,
      default: "",
      trim: true
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "Order must contain at least one item"
      }
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "Pay on Pickup / Delivery"
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Pending"
    },
    paidAt: {
      type: Date,
      default: null
    },
    paymentReference: {
      type: String,
      default: "",
      trim: true
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUS_LIST,
      default: ORDER_STATUSES.PLACED
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    cancelledReason: {
      type: String,
      default: "",
      trim: true
    },
    adminNotes: {
      type: String,
      default: "",
      trim: true
    },
    sheetsSynced: {
      type: Boolean,
      default: false
    },
    sheetsSyncError: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

orderSchema.index({ orderId: 1 }, { unique: true });
orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ customerEmail: 1, createdAt: -1 });
orderSchema.index({ customerRef: 1, createdAt: -1 });
orderSchema.index({ customerName: "text", orderId: "text", customerPhone: "text" });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
