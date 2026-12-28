const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PROD = NODE_ENV === "production";

const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGINS ||
  process.env.CLIENT_URL ||
  "https://jnapika.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
)
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const env = {
  NODE_ENV,
  IS_PROD,
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || "",
  CLIENT_ORIGINS,
  CLIENT_URL: process.env.CLIENT_URL || CLIENT_ORIGINS[0] || "http://localhost:5173",

  // JWT Configuration
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "",
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  JWT_REFRESH_COOKIE_NAME: process.env.JWT_REFRESH_COOKIE_NAME || "jnapika_refresh_token",
  JWT_CUSTOMER_REFRESH_COOKIE_NAME:
    process.env.JWT_CUSTOMER_REFRESH_COOKIE_NAME || "jnapika_customer_refresh",

  // Google Sheets (optional non-blocking mirror)
  SPREADSHEET_ID:
    process.env.SPREADSHEET_ID || "1fkEce1S11ooQstWLbAhQ68_BqZdKHt4c6E4T17UKR8Y",
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID || "",
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL || "",
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY || "",

  // Email / SMTP (optional — never simulated)
  SMTP_HOST: process.env.SMTP_HOST || "",
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER || "",
  SMTP_PASS: process.env.SMTP_PASS || "",
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_USER || "",

  // Uploads
  UPLOAD_DIR: path.resolve(__dirname, "..", process.env.UPLOAD_DIR || "uploads"),
  MAX_UPLOAD_MB: Number(process.env.MAX_UPLOAD_MB) || 5,
  PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL || ""
};

function assertCriticalConfig() {
  const missing = [];
  if (!env.MONGO_URI) missing.push("MONGO_URI");
  if (!env.JWT_ACCESS_SECRET) missing.push("JWT_ACCESS_SECRET");
  if (!env.JWT_REFRESH_SECRET) missing.push("JWT_REFRESH_SECRET");

  if (missing.length > 0) {
    if (IS_PROD) {
      throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }
    console.warn(
      `[config] Warning: missing env vars (${missing.join(", ")}). ` +
        `Please copy backend/.env.example to backend/.env and configure them.`
    );
  }
}

module.exports = { env, assertCriticalConfig };
