const mongoose = require("mongoose");

// Atomic counter for collision-free sequential order IDs (e.g. JNP-20261228-001)
const counterSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true
    },
    seq: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

counterSchema.index({ key: 1 }, { unique: true });

module.exports = mongoose.models.Counter || mongoose.model("Counter", counterSchema);
