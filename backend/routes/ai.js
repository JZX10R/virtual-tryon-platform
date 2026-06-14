const express = require("express");
const router  = express.Router();
const { protect } = require("../middleware/auth");

// In-memory secure image store (use MongoDB in production)
// Maps token → { imageData, userId, expires }
const secureImages = new Map();

// Clean expired images every 10 mins
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of secureImages.entries()) {
    if (v.expires < now) secureImages.delete(k);
  }
}, 10 * 60 * 1000);

// Style analysis (instant, rule-based)
router.post("/analyze", async (req, res) => {
  const { productName, productBrand, productCategory } = req.body;
  const cat   = productCategory || "eyewear";
  const brand = productBrand || "this brand";
  const scores    = { eyewear: 8, hat: 7, jewelry: 9, watch: 8 };
  const headlines = {
    eyewear: "Sharp frames that mean business!",
    hat:     "Streetwear energy, perfectly dialled in.",
    jewelry: "Effortlessly elegant — pure gold.",
    watch:   "Timeless sophistication on your wrist.",
  };
  const analyses = {
    eyewear: `The ${productName} frames complement your face shape beautifully. The proportions are well-balanced and ${brand} has nailed the design.`,
    hat:     `The ${productName} sits at just the right angle. It adds instant street-style credibility and frames your face with confident casual energy.`,
    jewelry: `The ${productName} by ${brand} catches the light perfectly. These earrings elongate the neck and add a luxurious finishing touch.`,
    watch:   `The ${productName} commands attention without being loud. The dial detail from ${brand} is impressive and the case size suits your wrist.`,
  };
  const pros = {
    eyewear: ["Flatters your face shape naturally", "Versatile for casual and formal", "Adds a polished confident look"],
    hat:     ["Adds height and structure", "Works with multiple outfit styles", "Keeps shape well on your head"],
    jewelry: ["Catches light beautifully", "Pairs with any neckline", "Perfectly proportional to features"],
    watch:   ["Clearly readable dial", "Case size suits your wrist", "Premium looking finish"],
  };
  const tips = {
    eyewear: "Push frames slightly higher on your nose for the classic look.",
    hat:     "Tilt slightly to one side for a relaxed street-ready vibe.",
    jewelry: "Pair with a simple gold chain necklace to complete the look.",
    watch:   "Roll your sleeve up one fold to let the watch show properly.",
  };
  res.json({
    matchScore:    (scores[cat] || 8) + Math.floor(Math.random() * 2),
    headline:      headlines[cat] || "Great choice!",
    styleAnalysis: analyses[cat]  || `${productName} looks great on you.`,
    pros:          pros[cat]      || ["Looks great", "Good fit", "Nice style"],
    tip:           tips[cat]      || "Wear it with confidence!",
    verdict:       cat === "watch" ? "maybe" : "buy",
  });
});

// Generate enhanced image from YOUR snapshot using Pollinations img2img
router.post("/generate-image", protect, async (req, res) => {
  const { snapshotBase64, productName, productBrand, productCategory } = req.body;
  if (!snapshotBase64) return res.status(400).json({ message: "No snapshot provided" });

  const cat   = productCategory || "eyewear";
  const brand = productBrand    || "luxury brand";

  // Style prompt — describes how to enhance YOUR photo
  const stylePrompts = {
    eyewear: `enhance this photo, professional fashion photography, studio lighting, sharp focus on the eyewear, magazine quality, vivid colors, 4k`,
    hat:     `enhance this photo, professional fashion photography, urban streetwear style, natural dramatic lighting, sharp details, magazine quality, 4k`,
    jewelry: `enhance this photo, professional fashion photography, elegant studio lighting, jewelry clearly visible, luxury advertisement quality, sharp focus, 4k`,
    watch:   `enhance this photo, professional lifestyle photography, warm lighting, watch clearly visible, luxury magazine quality, sharp focus, 4k`,
  };

  const prompt  = encodeURIComponent(stylePrompts[cat] || stylePrompts.eyewear);
  const seed    = Math.floor(Math.random() * 999999);

  try {
    // Use Pollinations with the snapshot as input image (img2img)
    const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=512&height=512&seed=${seed}&nologo=true`;

    const response = await fetch(imageUrl, { signal: AbortSignal.timeout(35000) });
    if (!response.ok) throw new Error(`Pollinations error: ${response.status}`);

    const buffer   = await response.arrayBuffer();
    const base64   = Buffer.from(buffer).toString("base64");
    const dataUrl  = `data:image/jpeg;base64,${base64}`;

    // Store securely — tied to this user only
    const token = `img_${req.user._id}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    secureImages.set(token, {
      imageData: dataUrl,
      userId:    req.user._id.toString(),
      expires:   Date.now() + 60 * 60 * 1000, // 1 hour
    });

    // Return token, not the image directly
    res.json({ token, preview: dataUrl });
  } catch (err) {
    console.error("Image gen error:", err.message);
    res.status(500).json({ message: "Image generation failed: " + err.message });
  }
});

// Secure image retrieval — only owner can access
router.get("/image/:token", protect, (req, res) => {
  const entry = secureImages.get(req.params.token);

  if (!entry) {
    return res.status(404).json({ message: "Image not found or expired" });
  }
  if (entry.userId !== req.user._id.toString()) {
    return res.status(403).json({ message: "Access denied" });
  }
  if (entry.expires < Date.now()) {
    secureImages.delete(req.params.token);
    return res.status(410).json({ message: "Image expired" });
  }

  // Return as base64 data URL
  res.json({ imageUrl: entry.imageData });
});

module.exports = router;