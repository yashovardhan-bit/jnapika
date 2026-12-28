/**
 * Secure Admin Account Setup Script (NO public registration exists)
 *
 * Usage:
 *   ADMIN_EMAIL=admin@jnapika.com ADMIN_PASSWORD=StrongPassword123! ADMIN_NAME="Jnapika Owner" node scripts/createAdmin.js
 * Or with CLI args:
 *   node scripts/createAdmin.js admin@jnapika.com StrongPassword123! "Jnapika Owner" superadmin
 */
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const AdminUser = require("../models/AdminUser");

async function main() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || "";
  const name = (process.argv[4] || process.env.ADMIN_NAME || "Jnapika Admin").trim();
  const role = (process.argv[5] || process.env.ADMIN_ROLE || "superadmin").trim();

  if (!email || !email.includes("@")) {
    console.error("Error: Provide a valid admin email via CLI arg or ADMIN_EMAIL env var.");
    process.exit(1);
  }

  if (!password || password.length < 8) {
    console.error("Error: Provide a strong admin password (at least 8 chars) via CLI arg or ADMIN_PASSWORD env var.");
    process.exit(1);
  }

  if (!["admin", "superadmin"].includes(role)) {
    console.error('Error: Role must be "admin" or "superadmin".');
    process.exit(1);
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await AdminUser.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = role;
    existing.isActive = true;
    await existing.save();
    console.log(`[createAdmin] Updated existing admin account: ${email} (role: ${role})`);
  } else {
    await AdminUser.create({
      name,
      email,
      passwordHash,
      role,
      isActive: true
    });
    console.log(`[createAdmin] Created new admin account: ${email} (role: ${role})`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[createAdmin] Failed:", err.message);
  mongoose.disconnect().finally(() => process.exit(1));
});
