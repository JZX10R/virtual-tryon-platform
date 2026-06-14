const mongoose = require("mongoose");

const tryOnSchema = new mongoose.Schema(
  {
    user:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product:   { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    imageUrl:  { type: String, required: true },   // saved canvas snapshot
    liked:     { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TryOn", tryOnSchema);
