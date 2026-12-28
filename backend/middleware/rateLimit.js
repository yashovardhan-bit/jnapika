const { rateLimit } = require("express-rate-limit");

const orderCreateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 min
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many order requests from this connection. Please try again shortly."
  }
});

const trackingLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 min
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many tracking requests. Please slow down and try again."
  }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Rate limit exceeded. Please try again later."
  }
});

module.exports = {
  orderCreateLimiter,
  trackingLimiter,
  apiLimiter
};
