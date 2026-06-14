const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true },
    brand:       { type: String, default: "" },
    category:    {
      type: String,
      enum: ["eyewear", "hat", "jewelry", "clothing", "watch"],
      required: true,
    },
    price:       { type: Number, required: true },
    description: { type: String, default: "" },
    imageUrl:    { type: String, required: true },   // Product thumbnail
    overlayUrl:  { type: String, required: true },   // PNG with transparency for overlay
    // Anchor offsets for overlay placement (tweak per product type)
    anchorConfig: {
      scaleX:   { type: Number, default: 1 },
      scaleY:   { type: Number, default: 1 },
      offsetX:  { type: Number, default: 0 },
      offsetY:  { type: Number, default: 0 },
    },
    inStock:     { type: Boolean, default: true },
    tags:        [String],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
