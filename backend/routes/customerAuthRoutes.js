const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const User = require("../models/User");
const { env } = require("../config/env");
const { requireCustomer } = require("../middleware/auth");
const {
  issueTokenPair,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  revokeRefreshToken,
  findValidStoredRefreshToken
} = require("../services/tokenService");

const router = express.Router();

const signupSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().trim().toLowerCase(),
  phone: z.string().min(6).max(20).trim(),
  password: z.string().min(6).max(128).optional(),
  avatar: z.string().max(500).optional()
});

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(1).optional(),
  name: z.string().optional(),
  phone: z.string().optional()
});

function sanitizeCustomer(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar || "",
    hostelAddress: user.hostelAddress || "",
    hasPassword: Boolean(user.passwordHash)
  };
}

// POST /api/customer-auth/signup
router.post("/signup", async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid signup details."
      });
    }

    const { name, email, phone, password, avatar } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered. Please log in instead."
      });
    }

    const passwordHash = password ? await bcrypt.hash(password, 12) : null;

    const customer = await User.create({
      name,
      email,
      phone,
      avatar: avatar || "",
      passwordHash,
      lastLoginAt: new Date()
    });

    const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
      subject: customer,
      subjectType: "customer",
      role: "customer",
      req
    });

    setRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      accessToken,
      user: sanitizeCustomer(customer)
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/customer-auth/login
router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    const { email, password } = parsed.data;
    const customer = await User.findOne({ email }).select("+passwordHash");
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Account not found. Please create a new account."
      });
    }

    if (customer.passwordHash) {
      if (!password) {
        return res.status(401).json({
          success: false,
          code: "PASSWORD_REQUIRED",
          message: "Please enter your password to log in."
        });
      }
      const ok = await bcrypt.compare(password, customer.passwordHash);
      if (!ok) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password."
        });
      }
    }

    customer.lastLoginAt = new Date();
    await customer.save();

    const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
      subject: customer,
      subjectType: "customer",
      role: "customer",
      req
    });

    setRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully!",
      accessToken,
      user: sanitizeCustomer(customer)
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/customer-auth/refresh
router.post("/refresh", async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.JWT_CUSTOMER_REFRESH_COOKIE_NAME];
    if (!incomingToken) {
      return res.status(401).json({ success: false, message: "No active session." });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch (_err) {
      clearRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME);
      return res.status(401).json({ success: false, message: "Session expired." });
    }

    const stored = await findValidStoredRefreshToken(incomingToken, "customer");
    if (!stored || decoded.type !== "customer") {
      clearRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME);
      return res.status(401).json({ success: false, message: "Session revoked." });
    }

    const customer = await User.findById(decoded.sub).select("+passwordHash");
    if (!customer || customer.isActive === false) {
      await revokeRefreshToken(incomingToken);
      clearRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME);
      return res.status(401).json({ success: false, message: "Customer not found." });
    }

    await revokeRefreshToken(incomingToken);
    const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
      subject: customer,
      subjectType: "customer",
      role: "customer",
      req
    });

    setRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

    return res.status(200).json({
      success: true,
      accessToken,
      user: sanitizeCustomer(customer)
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/customer-auth/logout
router.post("/logout", async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.JWT_CUSTOMER_REFRESH_COOKIE_NAME];
    if (incomingToken) await revokeRefreshToken(incomingToken);
    clearRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME);
    return res.status(200).json({ success: true, message: "Logged out." });
  } catch (err) {
    return next(err);
  }
});

// GET /api/customer-auth/me
router.get("/me", requireCustomer, async (req, res) => {
  return res.status(200).json({
    success: true,
    user: sanitizeCustomer(req.customer)
  });
});

// PUT /api/customer-auth/me
router.put("/me", requireCustomer, async (req, res, next) => {
  try {
    const allowed = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) allowed.name = req.body.name.trim();
    if (typeof req.body.phone === "string" && req.body.phone.trim()) allowed.phone = req.body.phone.trim();
    if (typeof req.body.avatar === "string") allowed.avatar = req.body.avatar.trim();
    if (typeof req.body.hostelAddress === "string") allowed.hostelAddress = req.body.hostelAddress.trim();

    if (typeof req.body.newPassword === "string" && req.body.newPassword.length >= 6) {
      allowed.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    }

    const updated = await User.findByIdAndUpdate(
      req.customer._id,
      { $set: allowed },
      { returnDocument: "after" }
    ).select("+passwordHash");

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: sanitizeCustomer(updated)
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
