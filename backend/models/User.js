const mongoose = require("mongoose");

// Preserves the existing "Users" collection while adding optional secure fields.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    avatar: {
      type: String,
      default: ""
    },
    hostelAddress: {
      type: String,
      default: "",
      trim: true
    },
    // Optional for backward compatibility with legacy customer accounts
    passwordHash: {
      type: String,
      select: false,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    lastLoginAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: "users"
  }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Users || mongoose.model("Users", userSchema);
