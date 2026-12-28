const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const path = require("path");

const { env, assertCriticalConfig } = require("./config/env");
const { connectDB } = require("./config/db");
const { initSocket } = require("./config/socket");

// Models (legacy + upgraded)
const User = require("./models/User");
const CartItem = require("./models/CartItem");
const Wishlist = require("./models/Wishlist");
const Product = require("./models/Product");

// Services & Middleware
const { createOrder } = require("./services/orderService");
const {
  issueTokenPair,
  setRefreshCookie
} = require("./services/tokenService");
const { optionalCustomer } = require("./middleware/auth");
const { apiLimiter, orderCreateLimiter } = require("./middleware/rateLimit");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

// API Routers
const authRoutes = require("./routes/authRoutes");
const customerAuthRoutes = require("./routes/customerAuthRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Guard Firebase Admin initialization so local/staging works without Firebase creds
if (
  env.FIREBASE_PROJECT_ID &&
  env.FIREBASE_CLIENT_EMAIL &&
  env.FIREBASE_PRIVATE_KEY
) {
  try {
    const { initializeApp, cert } = require("firebase-admin/app");
    initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
      })
    });
    console.log("[firebase] Firebase Admin initialized.");
  } catch (err) {
    console.warn("[firebase] Skipped initialization:", err.message);
  }
}

function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  // Security headers (permit cross-origin loading of uploaded product images)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  // CORS with credentials (required for HttpOnly refresh token cookies)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.CLIENT_ORIGINS.includes(origin) || env.CLIENT_ORIGINS.includes("*")) {
          return callback(null, true);
        }
        if (!env.IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked origin: ${origin}`));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Origin", "X-Requested-With", "Content-Type", "Accept", "Authorization"]
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // Serve uploaded product images statically
  app.use(
    "/uploads",
    express.static(env.UPLOAD_DIR, {
      maxAge: "7d",
      fallthrough: true
    })
  );

  // Health Check
  app.get("/", (_req, res) => {
    res.json({
      success: true,
      service: "Jnapika Backend API",
      status: "running"
    });
  });

  app.get("/api/health", (_req, res) => {
    const mongoose = require("mongoose");
    res.json({
      success: true,
      status: "ok",
      dbState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      timestamp: new Date().toISOString()
    });
  });

  // =============================================
  // MODERN REST API (/api/*)
  // =============================================
  app.use("/api", apiLimiter);
  app.use("/api/auth", authRoutes);
  app.use("/api/customer-auth", customerAuthRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/uploads", uploadRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/admin", adminRoutes);

  // =============================================
  // BACKWARD-COMPATIBLE LEGACY ENDPOINTS
  // =============================================

  // Legacy GET /products now returns real DB products!
  app.get("/products", async (_req, res, next) => {
    try {
      const products = await Product.find({ isAvailable: true }).sort({ createdAt: -1 }).lean();
      res.status(200).json({
        success: true,
        products: products.map((p) => ({
          ...p,
          id: p.legacyId || String(p._id),
          category: p.categorySlug
        }))
      });
    } catch (err) {
      next(err);
    }
  });

  // Legacy POST /order — now saves to MongoDB, generates trackingToken, pushes Socket.IO, mirrors to Sheets
  app.post("/order", orderCreateLimiter, optionalCustomer, async (req, res, next) => {
    try {
      const result = await createOrder(req.body, req.customer || null);
      return res.status(201).json({
        success: true,
        orderId: result.order.orderId,
        trackingToken: result.trackingToken,
        trackingUrl: result.trackingUrl,
        emailDelivery: result.emailDelivery,
        message: "Order saved successfully!"
      });
    } catch (err) {
      return next(err);
    }
  });

  // Legacy /login (backward compatible with existing AuthModal)
  app.post("/login", async (req, res, next) => {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const password = req.body.password;
      const existingUser = await User.findOne({ email }).select("+passwordHash");

      if (!existingUser) {
        return res.status(404).json({
          status: 404,
          success: false,
          message: "User not found!"
        });
      }

      if (existingUser.passwordHash) {
        if (!password || !(await bcrypt.compare(password, existingUser.passwordHash))) {
          return res.status(401).json({
            status: 401,
            success: false,
            code: "PASSWORD_REQUIRED",
            message: "Invalid email or password!"
          });
        }
      }

      const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
        subject: existingUser,
        subjectType: "customer",
        role: "customer",
        req
      });
      setRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

      const safeUser = {
        _id: existingUser._id,
        id: existingUser._id,
        name: existingUser.name,
        email: existingUser.email,
        phone: existingUser.phone,
        avatar: existingUser.avatar || "",
        hostelAddress: existingUser.hostelAddress || ""
      };

      return res.status(200).json({
        status: 200,
        success: true,
        message: "User found!",
        accessToken,
        data: safeUser
      });
    } catch (err) {
      return next(err);
    }
  });

  // Legacy /signup (backward compatible; hashes password if provided; never creates admins)
  app.post("/signup", async (req, res, next) => {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const name = String(req.body.name || "").trim();
      const phone = String(req.body.phone || "").trim();
      const avatar = String(req.body.avatar || "").trim();
      const password = req.body.password;

      if (!email || !name || !phone) {
        return res.status(400).json({
          status: 400,
          success: false,
          message: "Name, email, and phone are required."
        });
      }

      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({
          status: 409,
          success: false,
          message: "Email already existed!"
        });
      }

      const passwordHash = password ? await bcrypt.hash(String(password), 12) : null;
      const newUser = await User.create({ name, email, phone, avatar, passwordHash });

      const { accessToken, refreshToken, maxAgeMs } = await issueTokenPair({
        subject: newUser,
        subjectType: "customer",
        role: "customer",
        req
      });
      setRefreshCookie(res, env.JWT_CUSTOMER_REFRESH_COOKIE_NAME, refreshToken, maxAgeMs);

      const safeUser = {
        _id: newUser._id,
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        avatar: newUser.avatar || ""
      };

      return res.status(201).json({
        status: 200,
        success: true,
        message: "Signup successfully!",
        accessToken,
        data: safeUser
      });
    } catch (err) {
      return next(err);
    }
  });

  // Legacy /updateProfile
  app.put("/updateProfile", optionalCustomer, async (req, res, next) => {
    try {
      const email = String(req.body.email || req.customer?.email || "").trim().toLowerCase();
      if (!email) {
        return res.status(400).json({ success: false, message: "Email is required" });
      }
      if (req.customer && req.customer.email.toLowerCase() !== email) {
        return res.status(403).json({ success: false, message: "Forbidden profile update" });
      }
      const updatedUser = await User.findOneAndUpdate(
        { email },
        {
          $set: {
            name: req.body.name,
            phone: req.body.phone,
            ...(req.body.avatar !== undefined ? { avatar: req.body.avatar } : {}),
            ...(req.body.hostelAddress !== undefined ? { hostelAddress: req.body.hostelAddress } : {})
          }
        },
        { returnDocument: "after" }
      );
      if (!updatedUser) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user: updatedUser
      });
    } catch (err) {
      return next(err);
    }
  });

  // Legacy Cart Endpoints (preserved)
  app.post("/addItem", optionalCustomer, async (req, res, next) => {
    try {
      const { product, productuser } = req.body;
      const email = String(req.customer?.email || productuser || "").trim().toLowerCase();
      if (!email || !product?.id) {
        return res.status(400).json({ success: false, message: "Email and product id required" });
      }
      const quantity = Math.max(Number(product.quantity) || 1, 1);

      let cart = await CartItem.findOne({ email });
      if (!cart) {
        cart = await CartItem.create({
          email,
          cartItems: [
            {
              id: String(product.id),
              name: product.name,
              price: Number(product.effectivePrice ?? product.price) || 0,
              image: product.image || "",
              quantity
            }
          ]
        });
        return res.status(201).json({
          success: true,
          message: "Cart created successfully",
          cartItems: cart.cartItems
        });
      }

      const existingItem = cart.cartItems.find((item) => item.id === String(product.id));
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.cartItems.push({
          id: String(product.id),
          name: product.name,
          price: Number(product.effectivePrice ?? product.price) || 0,
          image: product.image || "",
          quantity: 1
        });
      }
      await cart.save();
      return res.status(200).json({
        success: true,
        message: "Item added successfully",
        cartItems: cart.cartItems
      });
    } catch (err) {
      return next(err);
    }
  });

  app.delete("/removeItem", optionalCustomer, async (req, res, next) => {
    try {
      const email = String(req.customer?.email || req.body.email || "").trim().toLowerCase();
      const { id } = req.body;
      const cart = await CartItem.findOne({ email });
      if (!cart) {
        return res.status(404).json({ success: false, message: "Cart not found" });
      }
      cart.cartItems = cart.cartItems.filter((item) => item.id !== String(id));
      await cart.save();
      return res.status(200).json({
        success: true,
        message: "Item removed successfully",
        cartItems: cart.cartItems
      });
    } catch (err) {
      return next(err);
    }
  });

  app.get("/getCart", optionalCustomer, async (req, res, next) => {
    try {
      const email = String(req.customer?.email || req.query.email || "").trim().toLowerCase();
      if (!email) {
        return res.status(200).json({ success: true, cartItems: [] });
      }
      const cart = await CartItem.findOne({ email }).lean();
      return res.status(200).json({
        success: true,
        cartItems: cart ? cart.cartItems : []
      });
    } catch (err) {
      return next(err);
    }
  });

  app.put("/updateQuantity", optionalCustomer, async (req, res, next) => {
    try {
      const { productId, productuser, newQty } = req.body;
      const email = String(req.customer?.email || productuser || "").trim().toLowerCase();
      const cart = await CartItem.findOne({ email });
      if (!cart) {
        return res.status(404).json({ message: "Cart not found" });
      }
      const item = cart.cartItems.find((i) => i.id === String(productId));
      if (!item) {
        return res.status(404).json({ message: "Product not found" });
      }
      item.quantity = Math.max(Number(newQty) || 1, 1);
      await cart.save();
      return res.status(200).json({
        success: true,
        message: "Quantity updated successfully",
        products: cart.cartItems
      });
    } catch (err) {
      return next(err);
    }
  });

  app.delete("/removecart", optionalCustomer, async (req, res, next) => {
    try {
      const email = String(req.customer?.email || req.body.email || "").trim().toLowerCase();
      await CartItem.findOneAndUpdate({ email }, { $set: { cartItems: [] } });
      return res.status(200).json({
        success: true,
        message: "Cart cleared successfully",
        cartItems: []
      });
    } catch (err) {
      return next(err);
    }
  });

  // Legacy Wishlist Endpoints (preserved)
  app.get("/getWishList", optionalCustomer, async (req, res, next) => {
    try {
      const email = String(req.customer?.email || req.query.email || "").trim().toLowerCase();
      if (!email) {
        return res.status(200).json({ success: true, items: [] });
      }
      const wishlist = await Wishlist.findOne({ email }).lean();
      return res.status(200).json({
        success: true,
        items: wishlist ? wishlist.items : []
      });
    } catch (err) {
      return next(err);
    }
  });

  app.post("/addwishlistItem", optionalCustomer, async (req, res, next) => {
    try {
      const { productId, useremail } = req.body;
      const email = String(req.customer?.email || useremail || "").trim().toLowerCase();
      if (!email || !productId) {
        return res.status(400).json({ success: false, message: "Email and productId required" });
      }
      let wishlist = await Wishlist.findOne({ email });
      if (!wishlist) {
        wishlist = await Wishlist.create({
          email,
          items: [{ id: String(productId) }]
        });
        return res.status(201).json({
          success: true,
          message: "Wishlist created successfully",
          items: wishlist.items
        });
      }
      const exists = wishlist.items.find((item) => item.id === String(productId));
      if (exists) {
        return res.status(200).json({
          success: true,
          message: "Item already exists in wishlist",
          items: wishlist.items
        });
      }
      wishlist.items.push({ id: String(productId) });
      await wishlist.save();
      return res.status(200).json({
        success: true,
        message: "Item added successfully",
        items: wishlist.items
      });
    } catch (err) {
      return next(err);
    }
  });

  app.delete("/removewishlistItem", optionalCustomer, async (req, res, next) => {
    try {
      const { productId, useremail } = req.body;
      const email = String(req.customer?.email || useremail || "").trim().toLowerCase();
      const wishlist = await Wishlist.findOne({ email });
      if (!wishlist) {
        return res.status(404).json({ success: false, message: "Wishlist not found!" });
      }
      wishlist.items = wishlist.items.filter((item) => item.id !== String(productId));
      await wishlist.save();
      return res.status(200).json({
        success: true,
        message: "Item removed from wishlist!",
        items: wishlist.items
      });
    } catch (err) {
      return next(err);
    }
  });

  // Ensure error handlers come last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  assertCriticalConfig();
  await connectDB();

  const app = createApp();
  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`[server] Jnapika API + Socket.IO running on port ${env.PORT} (${env.NODE_ENV})`);
  });

  return { app, httpServer };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("[server] Failed to start:", err.message);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
