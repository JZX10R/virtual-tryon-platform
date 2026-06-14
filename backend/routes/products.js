const express = require("express");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");

const router = express.Router();

// GET /api/products  — list all (optionally filter by category)
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search)   filter.name = { $regex: req.query.search, $options: "i" };
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/products/:id
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/products  (admin — no full admin system here, protect route is enough)
router.post("/", protect, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Seed demo products (dev helper)
router.post("/seed", async (req, res) => {
  try {
    await Product.deleteMany({});
    const demo = [
      {
        name: "Aviator Sunglasses",
        brand: "RayStyle",
        category: "eyewear",
        price: 129,
        description: "Classic metal-frame aviators with UV400 lenses.",
        imageUrl: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400",
        overlayUrl: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400",
        anchorConfig: { scaleX: 1.4, scaleY: 0.6, offsetX: 0, offsetY: -0.05 },
        tags: ["sunglasses", "aviator", "classic"],
      },
      {
        name: "Rectangular Glasses with Yellow Tint",
        brand: "VisionCo",
        category: "eyewear",
        price: 89,
        description: "Rectangular metal frame glasses with yellow tinted lenses.",
        imageUrl: '/images/yellow-glasses.png',
        overlayUrl: '/images/yellow-glasses.png',
        anchorConfig: { scaleX: 1.2, scaleY: 0.55, offsetX: 0, offsetY: -0.04 },
        tags: ["glasses", "rectangular", "yellow tint"],
      },
      {
        name: "Snapback Cap",
        brand: "UrbanHead",
        category: "hat",
        price: 45,
        description: "Structured flat-brim snapback in black.",
        imageUrl: "/images/white-cap.png",
        overlayUrl: "/images/white-cap.png",
        anchorConfig: { scaleX: 1.6, scaleY: 0.7, offsetX: 0, offsetY: -0.35 },
        tags: ["cap", "snapback", "streetwear"],
      },
      {
        name: "Gold Hoop Earrings",
        brand: "LuxMetal",
        category: "jewelry",
        price: 59,
        description: "14k gold-plated large hoop earrings.",
        imageUrl: "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=400",
        overlayUrl: "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=400",
        anchorConfig: { scaleX: 0.3, scaleY: 0.5, offsetX: 0, offsetY: 0.1 },
        tags: ["earrings", "gold", "hoop"],
      },
    ];
    const inserted = await Product.insertMany(demo);
    res.json({ message: `${inserted.length} demo products seeded`, products: inserted });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ message: "Not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
module.exports = router;
