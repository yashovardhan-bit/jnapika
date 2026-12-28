const crypto = require("crypto");
const { Server } = require("socket.io");
const { env } = require("./env");
const { verifyAccessToken } = require("../services/tokenService");

let ioInstance = null;

function hashTrackingToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.CLIENT_ORIGINS.includes(origin) || env.CLIENT_ORIGINS.includes("*")) {
          return callback(null, true);
        }
        if (!env.IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Socket CORS origin not allowed"));
      },
      credentials: true,
      methods: ["GET", "POST"]
    }
  });

  ioInstance.on("connection", (socket) => {
    // Admin room join — requires valid admin access JWT
    socket.on("admin:join", (payload = {}, ack) => {
      try {
        const token = payload.token || socket.handshake.auth?.token;
        if (!token) {
          if (typeof ack === "function") ack({ ok: false, message: "Missing token" });
          return;
        }
        const decoded = verifyAccessToken(token);
        if (decoded.type !== "admin" || !["admin", "superadmin"].includes(decoded.role)) {
          if (typeof ack === "function") ack({ ok: false, message: "Unauthorized" });
          return;
        }
        socket.data.adminId = decoded.sub;
        socket.join("admins");
        if (typeof ack === "function") ack({ ok: true });
      } catch (_err) {
        if (typeof ack === "function") ack({ ok: false, message: "Invalid or expired token" });
      }
    });

    socket.on("admin:leave", () => {
      socket.leave("admins");
    });

    // Customer order tracking room join — requires valid orderId + unguessable trackingToken
    // OR authenticated customer JWT who owns the order.
    socket.on("order:track:join", async (payload = {}, ack) => {
      try {
        const Order = require("../models/Order");
        const orderId = String(payload.orderId || "").trim().toUpperCase();
        const trackingToken = String(payload.trackingToken || "").trim();
        const customerJwt = payload.customerToken || "";

        if (!orderId) {
          if (typeof ack === "function") ack({ ok: false, message: "Order ID required" });
          return;
        }

        const order = await Order.findOne({ orderId }).select(
          "+trackingTokenHash customerEmail customerRef orderId"
        );
        if (!order) {
          if (typeof ack === "function") ack({ ok: false, message: "Order not found" });
          return;
        }

        let authorized = false;

        if (trackingToken && order.trackingTokenHash) {
          const incomingHash = hashTrackingToken(trackingToken);
          const a = Buffer.from(incomingHash, "hex");
          const b = Buffer.from(order.trackingTokenHash, "hex");
          if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            authorized = true;
          }
        }

        if (!authorized && customerJwt) {
          try {
            const decoded = verifyAccessToken(customerJwt);
            if (decoded.type === "customer") {
              if (
                (order.customerRef && String(order.customerRef) === String(decoded.sub)) ||
                (order.customerEmail &&
                  decoded.email &&
                  order.customerEmail.toLowerCase() === String(decoded.email).toLowerCase())
              ) {
                authorized = true;
              }
            }
          } catch (_err) {
            // Invalid customer JWT falls through to unauthorized
          }
        }

        if (!authorized) {
          if (typeof ack === "function") ack({ ok: false, message: "Unauthorized tracking access" });
          return;
        }

        socket.join(`order:${order.orderId}`);
        if (typeof ack === "function") ack({ ok: true, orderId: order.orderId });
      } catch (err) {
        console.error("[socket] order:track:join error:", err.message);
        if (typeof ack === "function") ack({ ok: false, message: "Failed to join tracking room" });
      }
    });

    socket.on("order:track:leave", (payload = {}) => {
      const orderId = String(payload.orderId || "").trim().toUpperCase();
      if (orderId) socket.leave(`order:${orderId}`);
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToAdmins(event, data) {
  if (ioInstance) {
    ioInstance.to("admins").emit(event, data);
  }
}

function emitToOrder(orderId, event, data) {
  if (ioInstance && orderId) {
    ioInstance.to(`order:${String(orderId).toUpperCase()}`).emit(event, data);
  }
}

module.exports = { initSocket, getIO, emitToAdmins, emitToOrder };
