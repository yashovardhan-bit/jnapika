const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Order = require("../models/Order");
const {
  ORDER_STATUS_LIST,
  PAYMENT_STATUSES,
  getAllowedNextStatuses
} = require("../constants/orderStatus");
const {
  createOrder,
  transitionOrderStatus,
  verifyTrackingTokenHash,
  sanitizeOrderForCustomer
} = require("../services/orderService");
const {
  requireAdmin,
  requireCustomer,
  optionalCustomer
} = require("../middleware/auth");
const { orderCreateLimiter, trackingLimiter } = require("../middleware/rateLimit");

const router = express.Router();

const statusUpdateSchema = z.object({
  status: z.enum(ORDER_STATUS_LIST),
  note: z.string().max(500).optional()
});

const paymentUpdateSchema = z.object({
  paymentStatus: z.enum(PAYMENT_STATUSES),
  paymentReference: z.string().max(120).optional()
});

// POST /api/orders — Public/Customer create order
router.post("/", orderCreateLimiter, optionalCustomer, async (req, res, next) => {
  try {
    const result = await createOrder(req.body, req.customer || null);
    return res.status(201).json({
      success: true,
      orderId: result.order.orderId,
      trackingToken: result.trackingToken,
      trackingUrl: result.trackingUrl,
      order: sanitizeOrderForCustomer(result.order),
      emailDelivery: result.emailDelivery,
      message: "Order saved successfully!"
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/track — Secure customer order tracking
// REQUIRES orderId + unguessable trackingToken (never predictable orderId alone!)
// OR authenticated customer JWT owning the order.
router.get("/track", trackingLimiter, optionalCustomer, async (req, res, next) => {
  try {
    const orderId = String(req.query.orderId || "").trim().toUpperCase();
    const token = String(req.query.token || "").trim();

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required to track an order."
      });
    }

    const order = await Order.findOne({ orderId }).select("+trackingTokenHash");
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or invalid tracking credentials."
      });
    }

    let authorized = false;

    if (token && verifyTrackingTokenHash(token, order.trackingTokenHash)) {
      authorized = true;
    }

    if (!authorized && req.customer) {
      const ownsByRef =
        order.customerRef && String(order.customerRef) === String(req.customer._id);
      const ownsByEmail =
        order.customerEmail &&
        req.customer.email &&
        order.customerEmail.toLowerCase() === req.customer.email.toLowerCase();
      if (ownsByRef || ownsByEmail) {
        authorized = true;
      }
    }

    if (!authorized) {
      return res.status(403).json({
        success: false,
        code: "TRACKING_AUTH_REQUIRED",
        message:
          "A valid tracking token (from your order confirmation link) or signed-in owner account is required to view this order."
      });
    }

    return res.status(200).json({
      success: true,
      order: sanitizeOrderForCustomer(order)
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/my-orders — Authenticated customer's own order history
router.get("/my-orders", requireCustomer, async (req, res, next) => {
  try {
    const orders = await Order.find({
      $or: [
        { customerRef: req.customer._id },
        { customerEmail: req.customer.email.toLowerCase() }
      ]
    })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      orders: orders.map(sanitizeOrderForCustomer)
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/my-orders/:orderId — Authenticated customer's single order (ownership enforced)
router.get("/my-orders/:orderId", requireCustomer, async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId || "").trim().toUpperCase();
    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const ownsByRef =
      order.customerRef && String(order.customerRef) === String(req.customer._id);
    const ownsByEmail =
      order.customerEmail &&
      order.customerEmail.toLowerCase() === req.customer.email.toLowerCase();

    if (!ownsByRef && !ownsByEmail) {
      return res.status(403).json({
        success: false,
        code: "ORDER_ACCESS_DENIED",
        message: "You do not have permission to view this order."
      });
    }

    return res.status(200).json({
      success: true,
      order: sanitizeOrderForCustomer(order)
    });
  } catch (err) {
    return next(err);
  }
});

// ========================
// ADMIN-ONLY ORDER ROUTES
// ========================

// GET /api/orders/admin/all — List orders with search, status, date filters & pagination
router.get("/admin/all", requireAdmin, async (req, res, next) => {
  try {
    const {
      status,
      paymentStatus,
      search,
      dateFrom,
      dateTo,
      page = 1,
      limit = 25
    } = req.query;

    const filter = {};

    if (status && status !== "all") {
      filter.orderStatus = status;
    }

    if (paymentStatus && paymentStatus !== "all") {
      filter.paymentStatus = paymentStatus;
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [
        { orderId: rx },
        { customerName: rx },
        { customerPhone: rx },
        { customerEmail: rx }
      ];
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        if (!Number.isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          filter.createdAt.$gte = start;
        }
      }
      if (dateTo) {
        const end = new Date(dateTo);
        if (!Number.isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = end;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) delete filter.createdAt;
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit).lean(),
      Order.countDocuments(filter)
    ]);

    const enriched = orders.map((o) => ({
      ...o,
      allowedNextStatuses: getAllowedNextStatuses(o.orderStatus)
    }));

    return res.status(200).json({
      success: true,
      orders: enriched,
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

// GET /api/orders/admin/:id — Single order full details for admin
router.get("/admin/:id", requireAdmin, async (req, res, next) => {
  try {
    const param = String(req.params.id).trim();
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { orderId: param.toUpperCase() };

    const order = await Order.findOne(query).lean();
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    return res.status(200).json({
      success: true,
      order: {
        ...order,
        allowedNextStatuses: getAllowedNextStatuses(order.orderStatus)
      }
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/admin/:id/status — Strict state transition + history + live customer notification
router.patch("/admin/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid status."
      });
    }

    const { order, emailDelivery } = await transitionOrderStatus({
      orderIdOrDbId: req.params.id,
      nextStatus: parsed.data.status,
      note: parsed.data.note || "",
      adminUser: req.admin
    });

    return res.status(200).json({
      success: true,
      message: `Order status updated to "${order.orderStatus}".`,
      order: {
        ...order.toObject(),
        allowedNextStatuses: getAllowedNextStatuses(order.orderStatus)
      },
      emailDelivery
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/admin/:id/payment — Record payment status
router.patch("/admin/:id/payment", requireAdmin, async (req, res, next) => {
  try {
    const parsed = paymentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid payment status."
      });
    }

    const param = String(req.params.id).trim();
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { orderId: param.toUpperCase() };

    const update = {
      paymentStatus: parsed.data.paymentStatus
    };
    if (parsed.data.paymentReference !== undefined) {
      update.paymentReference = parsed.data.paymentReference;
    }
    if (parsed.data.paymentStatus === "Paid") {
      update.paidAt = new Date();
    }

    const order = await Order.findOneAndUpdate(
      query,
      { $set: update },
      { returnDocument: "after" }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    return res.status(200).json({
      success: true,
      message: `Payment status updated to "${order.paymentStatus}".`,
      order: {
        ...order.toObject(),
        allowedNextStatuses: getAllowedNextStatuses(order.orderStatus)
      }
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/orders/admin/:id/notes — Save internal admin notes
router.patch("/admin/:id/notes", requireAdmin, async (req, res, next) => {
  try {
    const param = String(req.params.id).trim();
    const query = mongoose.Types.ObjectId.isValid(param)
      ? { _id: param }
      : { orderId: param.toUpperCase() };

    const order = await Order.findOneAndUpdate(
      query,
      { $set: { adminNotes: String(req.body.adminNotes || "").trim().slice(0, 1000) } },
      { returnDocument: "after" }
    );

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Admin notes saved.",
      order
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
