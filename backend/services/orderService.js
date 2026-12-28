const crypto = require("crypto");
const mongoose = require("mongoose");
const Counter = require("../models/Counter");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const StoreSetting = require("../models/StoreSetting");
const { getSheetsClient, isSheetsConfigured } = require("../googlesheets");
const { env } = require("../config/env");
const {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  canTransition,
  getCustomerMessage
} = require("../constants/orderStatus");
const {
  notifyAdminNewOrder,
  notifyCustomerOrderEvent
} = require("./notificationService");

function generateTrackingToken() {
  return crypto.randomBytes(24).toString("base64url");
}

function hashTrackingToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

function verifyTrackingTokenHash(rawToken, expectedHash) {
  if (!rawToken || !expectedHash) return false;
  const incomingHash = hashTrackingToken(rawToken);
  const a = Buffer.from(incomingHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function generateUniqueOrderId() {
  const now = new Date();
  const dateStr = now
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
    .replace(/-/g, "");
  const counterKey = `order:${dateStr}`;

  const counter = await Counter.findOneAndUpdate(
    { key: counterKey },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  return `JNP-${dateStr}-${String(counter.seq).padStart(3, "0")}`;
}

async function resolveProductForOrderItem(rawItem) {
  const identifier = rawItem.productId || rawItem.id || "";
  let product = null;

  if (identifier && mongoose.Types.ObjectId.isValid(String(identifier))) {
    product = await Product.findById(identifier);
  }
  if (!product && identifier) {
    product = await Product.findOne({ legacyId: String(identifier) });
  }
  const name = rawItem.product || rawItem.name || "";
  if (!product && name) {
    product = await Product.findOne({ name: String(name).trim() });
  }
  return product;
}

function parseNumericPrice(value) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }
  const match = String(value || "").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

async function mirrorOrderToGoogleSheets(order) {
  if (!isSheetsConfigured()) {
    return { synced: false, error: "Google Sheets credentials not configured" };
  }

  try {
    const settings = await StoreSetting.findOne({ singletonKey: "jnapika_settings" }).lean();
    if (settings && settings.enableGoogleSheetsSync === false) {
      return { synced: false, error: "Google Sheets sync disabled in settings" };
    }

    const sheets = getSheetsClient();
    if (!sheets) return { synced: false, error: "Sheets client unavailable" };

    const orderDate = new Date(order.createdAt || Date.now()).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata"
    });
    const rawPhone = String(order.customerPhone || "N/A").trim();
    const formattedPhone = rawPhone.startsWith("+") ? `'${rawPhone}` : rawPhone;

    const rows = order.items.map((item) => [
      order.orderId,
      orderDate,
      order.customerName,
      formattedPhone,
      order.customerEmail || "N/A",
      order.deliveryAddress,
      item.name,
      item.selectedColor || "Default",
      item.quantity,
      `₹${item.unitPrice}`,
      `₹${item.totalPrice}`,
      item.customNotes || order.customNotes || "None",
      order.orderStatus
    ]);

    await sheets.spreadsheets.values.append({
      spreadsheetId: env.SPREADSHEET_ID,
      range: "Orders!A:M",
      valueInputOption: "USER_ENTERED",
      requestBody: { values: rows }
    });

    await Order.updateOne(
      { _id: order._id },
      { $set: { sheetsSynced: true, sheetsSyncError: "" } }
    );
    return { synced: true, error: "" };
  } catch (err) {
    console.error("[sheets] Non-blocking sync failed:", err.message);
    await Order.updateOne(
      { _id: order._id },
      { $set: { sheetsSynced: false, sheetsSyncError: err.message } }
    ).catch(() => {});
    return { synced: false, error: err.message };
  }
}

async function createOrder(payload, authenticatedCustomer = null) {
  const idempotencyKey = payload.idempotencyKey
    ? String(payload.idempotencyKey).trim().slice(0, 128)
    : null;

  // Guard against duplicate order submissions
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey }).lean();
    if (existing) {
      const err = new Error("Duplicate order submission detected");
      err.statusCode = 409;
      err.code = "DUPLICATE_ORDER";
      err.existingOrderId = existing.orderId;
      throw err;
    }
  }

  const customerName = String(payload.customerName || payload.name || "").trim();
  const customerPhone = String(payload.phone || payload.customerPhone || "").trim();
  const rawEmail = String(payload.email || payload.customerEmail || authenticatedCustomer?.email || "").trim();
  const customerEmail = rawEmail && rawEmail.toUpperCase() !== "N/A" ? rawEmail.toLowerCase() : "";
  const deliveryAddress = String(payload.hostelAddress || payload.deliveryAddress || payload.address || "").trim();
  const customNotes = String(payload.customNotes || "").trim();
  const paymentMethod = PAYMENT_METHODS.includes(payload.paymentMethod)
    ? payload.paymentMethod
    : "Pay on Pickup / Delivery";

  if (!customerName || !customerPhone || !deliveryAddress) {
    const err = new Error("Customer name, phone number, and delivery address are required.");
    err.statusCode = 400;
    throw err;
  }

  const rawItems = Array.isArray(payload.items) && payload.items.length > 0
    ? payload.items
    : [
        {
          id: payload.productId || payload.id,
          product: payload.product,
          name: payload.product || payload.name,
          quantity: payload.quantity || 1,
          price: payload.price,
          selectedColor: payload.selectedColor,
          customNotes
        }
      ];

  const normalizedItems = [];
  let subtotal = 0;

  for (const rawItem of rawItems) {
    const qty = Math.floor(Number(rawItem.quantity) || 0);
    if (qty < 1 || qty > 100) {
      const err = new Error("Item quantity must be between 1 and 100.");
      err.statusCode = 400;
      throw err;
    }

    const dbProduct = await resolveProductForOrderItem(rawItem);

    if (dbProduct && !dbProduct.isAvailable) {
      const err = new Error(`"${dbProduct.name}" is currently unavailable.`);
      err.statusCode = 400;
      throw err;
    }

    if (dbProduct && dbProduct.stockQuantity < qty) {
      const err = new Error(
        `Insufficient stock for "${dbProduct.name}". Available: ${dbProduct.stockQuantity}.`
      );
      err.statusCode = 400;
      throw err;
    }

    // Use authoritative DB selling price when product exists in MongoDB
    const unitPrice = dbProduct
      ? Number(dbProduct.effectivePrice ?? dbProduct.price)
      : parseNumericPrice(rawItem.price ?? rawItem.unitPrice);

    const itemName = dbProduct ? dbProduct.name : String(rawItem.product || rawItem.name || "Handcrafted Gift").trim();
    const itemTotal = unitPrice * qty;
    subtotal += itemTotal;

    normalizedItems.push({
      productRef: dbProduct ? dbProduct._id : null,
      productLegacyId: dbProduct ? dbProduct.legacyId || "" : String(rawItem.id || ""),
      name: itemName,
      image: dbProduct ? dbProduct.image || "" : String(rawItem.image || ""),
      quantity: qty,
      unitPrice,
      totalPrice: itemTotal,
      selectedColor: String(rawItem.selectedColor || rawItem.color || "Default").trim(),
      customNotes: String(rawItem.customNotes || "").trim()
    });
  }

  const settings = await StoreSetting.findOne({ singletonKey: "jnapika_settings" }).lean().catch(() => null);
  let deliveryFee = 0;
  if (settings && settings.deliveryFee > 0) {
    deliveryFee =
      settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold
        ? 0
        : settings.deliveryFee;
  }
  const discount = 0;
  const totalAmount = Math.max(0, subtotal - discount + deliveryFee);

  // Link to existing customer record if authenticated or email matches
  let customerRef = authenticatedCustomer?._id || null;
  if (!customerRef && customerEmail) {
    const existingCustomer = await User.findOne({ email: customerEmail }).select("_id").lean();
    if (existingCustomer) customerRef = existingCustomer._id;
  }

  const orderId = await generateUniqueOrderId();
  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashTrackingToken(trackingToken);

  const initialHistoryEntry = {
    status: ORDER_STATUSES.PLACED,
    message: getCustomerMessage(ORDER_STATUSES.PLACED),
    note: "Order created",
    updatedByType: authenticatedCustomer ? "customer" : "system",
    updatedById: customerRef || null,
    updatedByName: customerName,
    timestamp: new Date()
  };

  let order;
  try {
    order = await Order.create({
      orderId,
      trackingTokenHash,
      idempotencyKey,
      customerRef,
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      customNotes,
      items: normalizedItems,
      subtotal,
      discount,
      deliveryFee,
      totalAmount,
      paymentMethod,
      paymentStatus: "Pending",
      orderStatus: ORDER_STATUSES.PLACED,
      statusHistory: [initialHistoryEntry]
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.idempotencyKey) {
      const dup = new Error("Duplicate order submission detected");
      dup.statusCode = 409;
      dup.code = "DUPLICATE_ORDER";
      throw dup;
    }
    throw err;
  }

  // Decrement stock safely for tracked products
  for (const item of normalizedItems) {
    if (item.productRef) {
      await Product.updateOne(
        { _id: item.productRef, stockQuantity: { $gte: item.quantity } },
        { $inc: { stockQuantity: -item.quantity } }
      ).catch((err) => console.error("[stock] update failed:", err.message));
    }
  }

  // Fire notifications (persisted + Socket.IO + optional real SMTP)
  await notifyAdminNewOrder(order).catch((err) =>
    console.error("[notify] admin notification error:", err.message)
  );
  const customerNotif = await notifyCustomerOrderEvent({
    order,
    type: "new_order",
    title: "Order Received",
    message: getCustomerMessage(ORDER_STATUSES.PLACED),
    trackingToken
  }).catch((err) => {
    console.error("[notify] customer notification error:", err.message);
    return null;
  });

  // Optional non-blocking Google Sheets backup
  mirrorOrderToGoogleSheets(order).catch(() => {});

  return {
    order,
    trackingToken,
    trackingUrl: `${env.CLIENT_URL}/track?orderId=${encodeURIComponent(order.orderId)}&token=${encodeURIComponent(trackingToken)}`,
    emailDelivery: customerNotif?.emailDelivery || { attempted: false, sent: false, reason: "" }
  };
}

async function transitionOrderStatus({ orderIdOrDbId, nextStatus, note = "", adminUser }) {
  const query = mongoose.Types.ObjectId.isValid(String(orderIdOrDbId))
    ? { _id: orderIdOrDbId }
    : { orderId: String(orderIdOrDbId).trim().toUpperCase() };

  const order = await Order.findOne(query);
  if (!order) {
    const err = new Error("Order not found");
    err.statusCode = 404;
    throw err;
  }

  const currentStatus = order.orderStatus;
  if (currentStatus === nextStatus) {
    const err = new Error(`Order is already in "${nextStatus}" status.`);
    err.statusCode = 400;
    throw err;
  }

  if (!canTransition(currentStatus, nextStatus)) {
    const err = new Error(
      `Invalid status transition from "${currentStatus}" to "${nextStatus}".`
    );
    err.statusCode = 400;
    err.code = "INVALID_STATUS_TRANSITION";
    throw err;
  }

  const cleanNote = String(note || "").trim();
  const message = getCustomerMessage(nextStatus, cleanNote);

  order.orderStatus = nextStatus;
  if (nextStatus === ORDER_STATUSES.CANCELLED) {
    order.cancelledReason = cleanNote || "Cancelled by admin";
  }

  order.statusHistory.push({
    status: nextStatus,
    message,
    note: cleanNote,
    updatedByType: "admin",
    updatedById: adminUser?._id || null,
    updatedByName: adminUser?.name || "Admin",
    timestamp: new Date()
  });

  await order.save();

  // Restore stock if cancelled
  if (nextStatus === ORDER_STATUSES.CANCELLED) {
    for (const item of order.items) {
      if (item.productRef) {
        await Product.updateOne(
          { _id: item.productRef },
          { $inc: { stockQuantity: item.quantity } }
        ).catch(() => {});
      }
    }
  }

  const notificationResult = await notifyCustomerOrderEvent({
    order,
    type: "status_update",
    title: `Order ${nextStatus}`,
    message
  }).catch((err) => {
    console.error("[notify] status update error:", err.message);
    return null;
  });

  return {
    order,
    emailDelivery: notificationResult?.emailDelivery || {
      attempted: false,
      sent: false,
      reason: ""
    }
  };
}

function sanitizeOrderForCustomer(order) {
  return {
    orderId: order.orderId,
    customerName: order.customerName,
    deliveryAddress: order.deliveryAddress,
    customNotes: order.customNotes,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    statusMessage: getCustomerMessage(order.orderStatus, order.cancelledReason),
    statusHistory: order.statusHistory,
    cancelledReason: order.cancelledReason || "",
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}

module.exports = {
  generateTrackingToken,
  hashTrackingToken,
  verifyTrackingTokenHash,
  generateUniqueOrderId,
  createOrder,
  transitionOrderStatus,
  sanitizeOrderForCustomer,
  mirrorOrderToGoogleSheets
};
