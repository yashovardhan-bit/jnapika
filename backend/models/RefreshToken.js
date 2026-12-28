const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: {
      type: String,
      required: true
    },
    subjectType: {
      type: String,
      enum: ["admin", "customer"],
      required: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    userAgent: {
      type: String,
      default: ""
    },
    ipAddress: {
      type: String,
      default: ""
    },
    expiresAt: {
      type: Date,
      required: true
    },
    revokedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

refreshTokenSchema.index({ tokenHash: 1 }, { unique: true });
refreshTokenSchema.index({ subjectType: 1, subjectId: 1 });
// Automatic MongoDB TTL cleanup after expiry
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports =
  mongoose.models.RefreshToken || mongoose.model("RefreshToken", refreshTokenSchema);
