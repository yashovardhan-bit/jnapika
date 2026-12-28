const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Order = require("../models/Order");
const User = require("../models/User");
const Notification = require("../models/Notification");
const StoreSetting = require("../models/StoreSetting");
const { ORDER_STATUSES } = require("../constants/orderStatus");
const { requireAdmin } = require("../middleware/auth");
const { isEmailConfigured } = require("../services/notificationService");
const { isSheetsConfigured } = require("../googlesheets");

const router = express.Router();

// Protect every admin route
router.use(requireAdmin);

// GET /api/admin/dashboard — KPIs, recent orders, status breakdown
router.get("/dashboard", async (_req, res, next) => {
  try {
    const [
      totalProducts,
      availableProducts,
      totalCategories,
      totalCustomers,
      totalOrders,
      newOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      revenueAgg,
      statusAgg,
      recentOrders,
      unreadNotifications,
      lowStockProducts
    ] = await Promise.all([
      Product.countDocuments({}),
      Product.countDocuments({ isAvailable: true }),
      Category.countDocuments({}),
      User.countDocuments({}),
      Order.countDocuments({}),
      Order.countDocuments({ orderStatus: ORDER_STATUSES.PLACED }),
      Order.countDocuments({
        orderStatus: {
          $in: [
            ORDER_STATUSES.PLACED,
            ORDER_STATUSES.CONFIRMED,
            ORDER_STATUSES.PREPARING,
            ORDER_STATUSES.READY
          ]
        }
      }),
      Order.countDocuments({ orderStatus: ORDER_STATUSES.COMPLETED }),
      Order.countDocuments({ orderStatus: ORDER_STATUSES.CANCELLED }),
      // Revenue strictly from actual recorded completed/paid non-cancelled orders
      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: ORDER_STATUSES.CANCELLED },
            $or: [
              { paymentStatus: "Paid" },
              { orderStatus: ORDER_STATUSES.COMPLETED }
            ]
          }
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" },
            paidRevenue: {
              $sum: {
                $cond: [{ $eq: ["$paymentStatus", "Paid"] }, "$totalAmount", 0]
              }
            }
          }
        }
      ]),
      Order.aggregate([
        { $group: { _id: "$orderStatus", count: { $sum: 1 }, amount: { $sum: "$totalAmount" } } }
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
      Notification.countDocuments({ recipientType: "admin", isRead: false }),
      Product.find({ stockQuantity: { $lte: 5 }, isAvailable: true })
        .sort({ stockQuantity: 1 })
        .limit(5)
        .select("name stockQuantity categorySlug image")
        .lean()
    ]);

    const rev = revenueAgg[0] || { totalRevenue: 0, paidRevenue: 0 };

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        availableProducts,
        totalCategories,
        totalCustomers,
        totalOrders,
        newOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: rev.totalRevenue,
        paidRevenue: rev.paidRevenue,
        unreadNotifications
      },
      statusBreakdown: statusAgg.map((s) => ({
        status: s._id,
        count: s.count,
        amount: s.amount
      })),
      recentOrders,
      lowStockProducts,
      integrations: {
        emailConfigured: isEmailConfigured(),
        googleSheetsConfigured: isSheetsConfigured()
      }
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/analytics — Revenue trend (14 days), top products, category performance
router.get("/analytics", async (req, res, next) => {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 14, 7), 90);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days + 1);
    startDate.setHours(0, 0, 0, 0);

    const [dailyTrend, topProducts, statusDistribution] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
            orderStatus: { $ne: ORDER_STATUSES.CANCELLED }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" }
            },
            orders: { $sum: 1 },
            revenue: { $sum: "$totalAmount" }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: ORDER_STATUSES.CANCELLED } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.name",
            quantitySold: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.totalPrice" }
          }
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 }
      ]),
      Order.aggregate([
        { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    return res.status(200).json({
      success: true,
      days,
      dailyTrend: dailyTrend.map((d) => ({
        date: d._id,
        orders: d.orders,
        revenue: d.revenue
      })),
      topProducts: topProducts.map((p) => ({
        name: p._id,
        quantitySold: p.quantitySold,
        revenue: p.revenue
      })),
      statusDistribution: statusDistribution.map((s) => ({
        status: s._id,
        count: s.count
      }))
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/customers — List customers with order counts & total spend
router.get("/customers", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    // Aggregate order stats grouped by customerEmail
    const orderStats = await Order.aggregate([
      {
        $group: {
          _id: { $toLower: "$customerEmail" },
          orderCount: { $sum: 1 },
          totalSpent: {
            $sum: {
              $cond: [{ $ne: ["$orderStatus", ORDER_STATUSES.CANCELLED] }, "$totalAmount", 0]
            }
          },
          lastOrderAt: { $max: "$createdAt" }
        }
      }
    ]);
    const statsMap = new Map(orderStats.map((s) => [s._id, s]));

    const customers = users.map((u) => {
      const st = statsMap.get(String(u.email || "").toLowerCase()) || {
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null
      };
      return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        avatar: u.avatar || "",
        hostelAddress: u.hostelAddress || "",
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        orderCount: st.orderCount,
        totalSpent: st.totalSpent,
        lastOrderAt: st.lastOrderAt
      };
    });

    // Also include guest order customers who haven't signed up yet
    if (!search) {
      const userEmails = new Set(users.map((u) => String(u.email || "").toLowerCase()));
      const guestOrders = await Order.aggregate([
        {
          $match: {
            customerEmail: { $nin: Array.from(userEmails) }
          }
        },
        {
          $group: {
            _id: { $toLower: "$customerPhone" },
            name: { $last: "$customerName" },
            email: { $last: "$customerEmail" },
            phone: { $last: "$customerPhone" },
            hostelAddress: { $last: "$deliveryAddress" },
            orderCount: { $sum: 1 },
            totalSpent: {
              $sum: {
                $cond: [{ $ne: ["$orderStatus", ORDER_STATUSES.CANCELLED] }, "$totalAmount", 0]
              }
            },
            lastOrderAt: { $max: "$createdAt" }
          }
        }
      ]);

      guestOrders.forEach((g) => {
        customers.push({
          _id: `guest:${g.phone}`,
          isGuest: true,
          name: g.name,
          email: g.email || "—",
          phone: g.phone,
          hostelAddress: g.hostelAddress,
          orderCount: g.orderCount,
          totalSpent: g.totalSpent,
          lastOrderAt: g.lastOrderAt
        });
      });
    }

    return res.status(200).json({ success: true, customers });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/customers/:id/orders — Customer order history
router.get("/customers/:id/orders", async (req, res, next) => {
  try {
    const param = String(req.params.id).trim();
    let query = null;
    let customer = null;

    if (param.startsWith("guest:")) {
      const phone = param.slice(6);
      query = { customerPhone: phone };
      customer = { name: "Guest Customer", phone };
    } else if (mongoose.Types.ObjectId.isValid(param)) {
      customer = await User.findById(param).lean();
      if (!customer) {
        return res.status(404).json({ success: false, message: "Customer not found." });
      }
      query = {
        $or: [
          { customerRef: customer._id },
          { customerEmail: customer.email.toLowerCase() }
        ]
      };
    } else {
      return res.status(400).json({ success: false, message: "Invalid customer ID." });
    }

    const orders = await Order.find(query).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      customer,
      orders
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/notifications — Persistent admin notification feed
router.get("/notifications", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipientType: "admin" }).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ recipientType: "admin", isRead: false })
    ]);
    return res.status(200).json({ success: true, notifications, unreadCount });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/notifications/:id/read
router.patch("/notifications/:id/read", async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientType: "admin" },
      { $set: { isRead: true, readAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }
    return res.status(200).json({ success: true, notification });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/notifications/read-all
router.patch("/notifications/read-all", async (_req, res, next) => {
  try {
    await Notification.updateMany(
      { recipientType: "admin", isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return res.status(200).json({ success: true, message: "All notifications marked as read." });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/settings
router.get("/settings", async (_req, res, next) => {
  try {
    let settings = await StoreSetting.findOne({ singletonKey: "jnapika_settings" }).lean();
    if (!settings) {
      settings = await StoreSetting.create({ singletonKey: "jnapika_settings" });
    }
    return res.status(200).json({
      success: true,
      settings,
      integrations: {
        emailConfigured: isEmailConfigured(),
        googleSheetsConfigured: isSheetsConfigured()
      }
    });
  } catch (err) {
    return next(err);
  }
});

const settingsSchema = z.object({
  storeName: z.string().min(1).max(80).optional(),
  tagline: z.string().max(240).optional(),
  ownerPhone: z.string().max(40).optional(),
  ownerWhatsApp: z.string().max(30).optional(),
  ownerEmail: z.string().email().or(z.literal("")).optional(),
  pickupAddress: z.string().max(300).optional(),
  deliveryFee: z.coerce.number().min(0).optional(),
  freeDeliveryThreshold: z.coerce.number().min(0).optional(),
  enableEmailNotifications: z.boolean().optional(),
  enableGoogleSheetsSync: z.boolean().optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  orderConfirmationMessage: z.string().max(400).optional()
});

// PUT /api/admin/settings
router.put("/settings", async (req, res, next) => {
  try {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid settings values."
      });
    }

    const settings = await StoreSetting.findOneAndUpdate(
      { singletonKey: "jnapika_settings" },
      { $set: parsed.data },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      message: "Settings saved successfully.",
      settings
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
