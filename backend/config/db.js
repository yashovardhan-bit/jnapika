const dns = require("dns");
const mongoose = require("mongoose");
const { env } = require("./env");

async function connectDB(uri = env.MONGO_URI) {
  if (!uri) {
    throw new Error("MONGO_URI is not configured in environment variables.");
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      autoIndex: true
    });
  } catch (err) {
    // Windows / local router DNS frequently refuses mongodb+srv SRV lookups.
    // Retry once using public DNS resolvers (Google / Cloudflare).
    const isSrvDnsError =
      uri.startsWith("mongodb+srv://") &&
      (err.code === "ECONNREFUSED" || /querySrv/i.test(err.message || ""));

    if (!isSrvDnsError) {
      throw err;
    }

    console.warn("[db] Local DNS refused SRV lookup. Retrying with public DNS (8.8.8.8, 1.1.1.1)...");
    dns.setServers(["8.8.8.8", "1.1.1.1"]);

    await mongoose.connect(uri, {
      autoIndex: true
    });
  }

  console.log("[db] MongoDB connected:", mongoose.connection.host || "connected");
  return mongoose.connection;
}

module.exports = { connectDB };
