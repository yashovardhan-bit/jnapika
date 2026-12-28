const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const RefreshToken = require("../models/RefreshToken");

function parseDurationToMs(duration, fallbackMs) {
  if (!duration) return fallbackMs;
  const match = String(duration).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const val = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * (multipliers[unit] || 1000);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(String(token || "")).digest("hex");
}

function signAccessToken({ sub, type, role, email, name }) {
  if (!env.JWT_ACCESS_SECRET) {
    throw new Error("JWT_ACCESS_SECRET is not configured");
  }
  return jwt.sign(
    {
      sub: String(sub),
      type,
      role,
      email,
      name
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
}

function signRefreshToken({ sub, type, role }) {
  if (!env.JWT_REFRESH_SECRET) {
    throw new Error("JWT_REFRESH_SECRET is not configured");
  }
  return jwt.sign(
    {
      sub: String(sub),
      type,
      role,
      jti: crypto.randomBytes(16).toString("hex")
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

async function issueTokenPair({ subject, subjectType, role, req }) {
  const accessToken = signAccessToken({
    sub: subject._id,
    type: subjectType,
    role,
    email: subject.email,
    name: subject.name
  });

  const refreshToken = signRefreshToken({
    sub: subject._id,
    type: subjectType,
    role
  });

  const ttlMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000);
  const expiresAt = new Date(Date.now() + ttlMs);

  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    subjectType,
    subjectId: subject._id,
    userAgent: req?.headers?.["user-agent"] || "",
    ipAddress: req?.ip || "",
    expiresAt
  });

  return { accessToken, refreshToken, expiresAt, maxAgeMs: ttlMs };
}

function getRefreshCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.IS_PROD,
    sameSite: env.IS_PROD ? "none" : "lax",
    path: "/",
    maxAge: maxAgeMs
  };
}

function setRefreshCookie(res, cookieName, token, maxAgeMs) {
  res.cookie(cookieName, token, getRefreshCookieOptions(maxAgeMs));
}

function clearRefreshCookie(res, cookieName) {
  res.clearCookie(cookieName, {
    httpOnly: true,
    secure: env.IS_PROD,
    sameSite: env.IS_PROD ? "none" : "lax",
    path: "/"
  });
}

async function revokeRefreshToken(token) {
  if (!token) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(token), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

async function findValidStoredRefreshToken(token, expectedSubjectType) {
  const record = await RefreshToken.findOne({
    tokenHash: hashToken(token),
    subjectType: expectedSubjectType,
    revokedAt: null,
    expiresAt: { $gt: new Date() }
  });
  return record;
}

module.exports = {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  issueTokenPair,
  setRefreshCookie,
  clearRefreshCookie,
  revokeRefreshToken,
  findValidStoredRefreshToken
};
