const express = require("express");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const TryOn = require("../models/TryOn");
const { protect } = require("../middleware/auth");

const router = express.Router();

// POST /api/tryon/save  — save a base64 canvas snapshot
router.post("/save", protect, async (req, res) => {
  try {
    const { productId, imageBase64 } = req.body;
    if (!imageBase64) return res.status(400).json({ message: "No image data provided" });

    // Strip data URL prefix and write to disk
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const filename = `${uuidv4()}.png`;
    const filepath = path.join(__dirname, "../uploads", filename);
    fs.writeFileSync(filepath, Buffer.from(base64Data, "base64"));

    const imageUrl = `/uploads/${filename}`;
    const tryOn = await TryOn.create({ user: req.user._id, product: productId, imageUrl });
    res.status(201).json({ message: "Saved!", tryOn });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tryon/my  — get current user's saved looks
router.get("/my", protect, async (req, res) => {
  try {
    const looks = await TryOn.find({ user: req.user._id })
      .populate("product", "name category imageUrl")
      .sort({ createdAt: -1 });
    res.json(looks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tryon/:id
router.delete("/:id", protect, async (req, res) => {
  try {
    const tryOn = await TryOn.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!tryOn) return res.status(404).json({ message: "Not found" });

    // Remove file from disk
    const filepath = path.join(__dirname, "..", tryOn.imageUrl);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);

    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
