const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const AdminUser = require("../models/AdminUser");
const { env } = require("../config/env");
const { requireAdmin } = require("../middleware/auth");
const {
  issueTokenPair,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  revokeRefreshToken,
  findValidStoredRefreshToken
} = require("../services/tokenService");

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email("Valid email is required").trim().toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters")
});

const profileUpdateSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  currentPassword: z.string().min(6).optional(),
  newPassword: z.string().min(8).max(128).optional()
});

function sanitizeAdmin(admin) {
  return {
    id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt
  };
}

// POST /api/auth/login — Admin Login ONLY (no public registration route exists)
router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid email or password format."
      });
    }

    const { email, password } = parsed.data;
    const admin = await AdminUser.findOne({ email }).select("+passwordHash");

    if (!admin || !admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
      subject: admin,
      subjectType: "admin",
      role: admin.role,
      req
    });

    setRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

    return res.status(200).json({
      success: true,
      accessToken,
      admin: sanitizeAdmin(admin)
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/refresh — Rotate refresh token & issue new access token
router.post("/refresh", async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.JWT_REFRESH_COOKIE_NAME];
    if (!incomingToken) {
      return res.status(401).json({
        success: false,
        code: "NO_REFRESH_TOKEN",
        message: "No active session found. Please log in."
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch (_err) {
      clearRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME);
      return res.status(401).json({
        success: false,
        code: "REFRESH_TOKEN_EXPIRED",
        message: "Session expired. Please log in again."
      });
    }

    if (decoded.type !== "admin") {
      clearRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME);
      return res.status(403).json({
        success: false,
        message: "Invalid session type."
      });
    }

    const stored = await findValidStoredRefreshToken(incomingToken, "admin");
    if (!stored) {
      clearRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME);
      return res.status(401).json({
        success: false,
        code: "REFRESH_TOKEN_REVOKED",
        message: "Session is no longer valid. Please log in again."
      });
    }

    const admin = await AdminUser.findById(decoded.sub);
    if (!admin || !admin.isActive) {
      await revokeRefreshToken(incomingToken);
      clearRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME);
      return res.status(401).json({
        success: false,
        message: "Admin account inactive or not found."
      });
    }

    // Rotate refresh token
    await revokeRefreshToken(incomingToken);
    const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
      subject: admin,
      subjectType: "admin",
      role: admin.role,
      req
    });

    setRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

    return res.status(200).json({
      success: true,
      accessToken,
      admin: sanitizeAdmin(admin)
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout — Revoke refresh token & clear cookie
router.post("/logout", async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.[env.JWT_REFRESH_COOKIE_NAME];
    if (incomingToken) {
      await revokeRefreshToken(incomingToken);
    }
    clearRefreshCookie(res, env.JWT_REFRESH_COOKIE_NAME);
    return res.status(200).json({
      success: true,
      message: "Logged out successfully."
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me — Current admin profile
router.get("/me", requireAdmin, async (req, res) => {
  return res.status(200).json({
    success: true,
    admin: sanitizeAdmin(req.admin)
  });
});

// PUT /api/auth/me — Update admin profile / password
router.put("/me", requireAdmin, async (req, res, next) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid input."
      });
    }

    const admin = await AdminUser.findById(req.admin._id).select("+passwordHash");
    if (!admin) {
      return res.status(404).json({ success: false, message: "Admin not found." });
    }

    if (parsed.data.name) {
      admin.name = parsed.data.name;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return res.status(400).json({
          success: false,
          message: "Current password is required to set a new password."
        });
      }
      const matches = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
      if (!matches) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect."
        });
      }
      admin.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    }

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      admin: sanitizeAdmin(admin)
    });
  } catch (err) {
    return next(err);
  }
});

// Explicitly block any public admin registration attempts
router.post("/register", (_req, res) => {
  return res.status(403).json({
    success: false,
    message: "Public admin registration is disabled. Use the backend createAdmin script."
  });
});

module.exports = router;
