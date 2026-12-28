const nodemailer = require("nodemailer");
const { env } = require("../config/env");
const { emitToAdmins, emitToOrder } = require("../config/socket");
const Notification = require("../models/Notification");
const StoreSetting = require("../models/StoreSetting");

let cachedTransporter = null;

function isEmailConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
      }
    });
  }
  return cachedTransporter;
}

async function sendEmailIfConfigured({ to, subject, html, text }) {
  if (!to || !String(to).includes("@")) {
    return { attempted: false, sent: false, reason: "No valid recipient email" };
  }

  let settings = null;
  try {
    settings = await StoreSetting.findOne({ singletonKey: "jnapika_settings" }).lean();
  } catch (_err) {
    // non-fatal
  }
  if (settings && settings.enableEmailNotifications === false) {
    return { attempted: false, sent: false, reason: "Email notifications disabled in settings" };
  }

  const transporter = getTransporter();
  if (!transporter) {
    return {
      attempted: false,
      sent: false,
      reason: "SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM)"
    };
  }

  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
      html
    });
    return { attempted: true, sent: true, reason: "", sentAt: new Date() };
  } catch (err) {
    console.error("[email] Send failed:", err.message);
    return { attempted: true, sent: false, reason: err.message };
  }
}

function buildOrderStatusEmailHtml({ customerName, orderId, status, message, trackingUrl }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #fce8e6; border-radius: 16px; overflow: hidden; background: #fff;">
      <div style="background: #fff0ed; padding: 20px 24px; border-bottom: 1px solid #fce8e6;">
        <h2 style="margin: 0; color: #d95e68; font-size: 22px;">Jnapika Handcrafted Gifts</h2>
        <p style="margin: 4px 0 0; color: #666; font-size: 13px;">Order Update Notification</p>
      </div>
      <div style="padding: 24px; color: #2d2b2b;">
        <p style="margin: 0 0 12px;">Hi <strong>${escapeHtml(customerName || "Valued Customer")}</strong>,</p>
        <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.5;">${escapeHtml(message)}</p>
        <div style="background: #fff9f7; border: 1px solid #fce8e6; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
          <div style="font-size: 13px; color: #777;">Order ID</div>
          <div style="font-size: 18px; font-weight: bold; color: #d95e68;">#${escapeHtml(orderId)}</div>
          <div style="font-size: 13px; color: #777; margin-top: 8px;">Current Status</div>
          <div style="font-size: 15px; font-weight: bold; color: #2d2b2b;">${escapeHtml(status)}</div>
        </div>
        ${
          trackingUrl
            ? `<a href="${escapeHtml(trackingUrl)}" style="display:inline-block;background:#d95e68;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold;font-size:14px;">Track Your Order</a>`
            : ""
        }
        <p style="margin: 22px 0 0; font-size: 12px; color: #888;">Handcrafted with love by Jnapika.</p>
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function notifyAdminNewOrder(order) {
  const title = `New Order #${order.orderId}`;
  const message = `${order.customerName} placed an order worth ₹${order.totalAmount} (${order.items.length} item${order.items.length === 1 ? "" : "s"}).`;

  const settings = await StoreSetting.findOne({ singletonKey: "jnapika_settings" }).lean().catch(() => null);
  const adminEmail = settings?.ownerEmail || "";

  const emailDelivery = adminEmail
    ? await sendEmailIfConfigured({
        to: adminEmail,
        subject: `[Jnapika] New Order #${order.orderId}`,
        text: `${title}\n${message}\nDelivery: ${order.deliveryAddress}\nPhone: ${order.customerPhone}`,
        html: buildOrderStatusEmailHtml({
          customerName: "Jnapika Admin",
          orderId: order.orderId,
          status: order.orderStatus,
          message,
          trackingUrl: `${env.CLIENT_URL}/admin/orders`
        })
      })
    : { attempted: false, sent: false, reason: "No admin email configured" };

  const notification = await Notification.create({
    recipientType: "admin",
    orderRef: order._id,
    orderId: order.orderId,
    type: "new_order",
    title,
    message,
    emailDelivery
  });

  emitToAdmins("order:new", {
    notification,
    order: {
      _id: order._id,
      orderId: order.orderId,
      customerName: order.customerName,
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      itemCount: order.items.length,
      createdAt: order.createdAt
    }
  });

  return notification;
}

async function notifyCustomerOrderEvent({
  order,
  type = "status_update",
  title,
  message,
  trackingToken = ""
}) {
  const trackingUrl = trackingToken
    ? `${env.CLIENT_URL}/track?orderId=${encodeURIComponent(order.orderId)}&token=${encodeURIComponent(trackingToken)}`
    : `${env.CLIENT_URL}/track?orderId=${encodeURIComponent(order.orderId)}`;

  const emailDelivery = await sendEmailIfConfigured({
    to: order.customerEmail,
    subject: `[Jnapika] ${title} - #${order.orderId}`,
    text: `${title}\n${message}\nOrder ID: #${order.orderId}\nStatus: ${order.orderStatus}\nTrack: ${trackingUrl}`,
    html: buildOrderStatusEmailHtml({
      customerName: order.customerName,
      orderId: order.orderId,
      status: order.orderStatus,
      message,
      trackingUrl
    })
  });

  const notification = await Notification.create({
    recipientType: "customer",
    recipientId: order.customerRef || null,
    recipientEmail: order.customerEmail || "",
    orderRef: order._id,
    orderId: order.orderId,
    type,
    title,
    message,
    emailDelivery
  });

  emitToOrder(order.orderId, "order:statusUpdated", {
    orderId: order.orderId,
    orderStatus: order.orderStatus,
    message,
    statusHistory: order.statusHistory,
    cancelledReason: order.cancelledReason || "",
    paymentStatus: order.paymentStatus,
    updatedAt: order.updatedAt || new Date().toISOString()
  });

  return { notification, emailDelivery };
}

module.exports = {
  isEmailConfigured,
  sendEmailIfConfigured,
  notifyAdminNewOrder,
  notifyCustomerOrderEvent
};
