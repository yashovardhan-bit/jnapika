const AdminUser = require("../models/AdminUser");
const User = require("../models/User");
const { verifyAccessToken } = require("../services/tokenService");

function extractBearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || "";
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

async function requireAdmin(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        code: "NO_TOKEN",
        message: "Authentication required. Please log in."
      });
    }

    const decoded = verifyAccessToken(token);
    if (decoded.type !== "admin" || !["admin", "superadmin"].includes(decoded.role)) {
      return res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "Administrator access required."
      });
    }

    const admin = await AdminUser.findById(decoded.sub);
    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        code: "ADMIN_INACTIVE",
        message: "Admin account not found or deactivated."
      });
    }

    req.admin = admin;
    req.auth = decoded;
    return next();
  } catch (err) {
    const isExpired = err.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      code: isExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
      message: isExpired
        ? "Your session has expired. Please refresh or log in again."
        : "Invalid authentication token."
    });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        code: "INSUFFICIENT_ROLE",
        message: "You do not have permission to perform this action."
      });
    }
    return next();
  };
}

async function requireCustomer(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        code: "NO_TOKEN",
        message: "Customer authentication required."
      });
    }

    const decoded = verifyAccessToken(token);
    if (decoded.type !== "customer") {
      return res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "Customer account required."
      });
    }

    const customer = await User.findById(decoded.sub);
    if (!customer || customer.isActive === false) {
      return res.status(401).json({
        success: false,
        code: "CUSTOMER_INACTIVE",
        message: "Customer account not found or deactivated."
      });
    }

    req.customer = customer;
    req.auth = decoded;
    return next();
  } catch (err) {
    const isExpired = err.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      code: isExpired ? "TOKEN_EXPIRED" : "INVALID_TOKEN",
      message: isExpired ? "Session expired." : "Invalid authentication token."
    });
  }
}

async function optionalCustomer(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();
    const decoded = verifyAccessToken(token);
    if (decoded.type === "customer") {
      const customer = await User.findById(decoded.sub);
      if (customer && customer.isActive !== false) {
        req.customer = customer;
        req.auth = decoded;
      }
    }
  } catch (_err) {
    // optional auth — ignore invalid tokens here
  }
  return next();
}

module.exports = {
  extractBearerToken,
  requireAdmin,
  requireRole,
  requireCustomer,
  optionalCustomer
};
