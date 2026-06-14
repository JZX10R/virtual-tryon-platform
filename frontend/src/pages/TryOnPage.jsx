import { useState, useRef, useEffect } from "react";
import Webcam from "react-webcam";
import axios from "axios";
import { useProducts } from "../hooks/useProducts.js";
import { useAuth } from "../hooks/useAuth.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { draw3DOverlay, tickAnimation } from "../utils/overlayUtils.js";

const CATEGORIES = ["all", "eyewear", "hat", "jewelry", "watch"];

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

export default function TryOnPage() {
  const { user } = useAuth();
  const [category, setCategory]           = useState("");
  const { products, loading }             = useProducts(category === "all" ? "" : category);
  const [selected, setSelected]           = useState(null);
  const [mode, setMode]                   = useState("camera");
  const [uploadedImg, setUploadedImg]     = useState(null);
  const [tracking, setTracking]           = useState(false);
  const [saving, setSaving]               = useState(false);
  const [savedMsg, setSavedMsg]           = useState("");
  const [faceMeshReady, setFaceMeshReady] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("Initialising…");
  const [debugMsg, setDebugMsg]           = useState("");
  const [aiResult, setAiResult]           = useState(null);
  const [aiLoading, setAiLoading]         = useState(false);
  const [showModal, setShowModal]         = useState(false);

  const webcamRef    = useRef(null);
  const canvasRef    = useRef(null);
  const faceMeshRef  = useRef(null);
  const animFrameRef = useRef(null);
  const selectedRef  = useRef(null);
  const landmarksRef = useRef(null);

  useEffect(() => { selectedRef.current = selected; }, [selected]);

  useEffect(() => {
    async function init() {
      try {
        setLoadingStatus("Loading scripts…");
        await loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/face_mesh.js");
        setLoadingStatus("Initialising FaceMesh…");
        const fm = new window.FaceMesh({
          locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${f}`,
        });
        fm.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
        fm.onResults((r) => { landmarksRef.current = r.multiFaceLandmarks?.[0] || null; });
        setLoadingStatus("Downloading WASM…");
        await fm.initialize();
        faceMeshRef.current = fm;
        setFaceMeshReady(true);
      } catch (err) {
        console.error(err); setFaceMeshReady("error");
      }
    }
    init();
    return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current); };
  }, []);

  useEffect(() => {
    if (mode !== "camera" || faceMeshReady !== true || !tracking) return;
    let running = true; let fi = 0;

    async function loop() {
      if (!running) return;
      const video  = webcamRef.current?.video;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) {
        animFrameRef.current = requestAnimationFrame(loop); return;
      }
      if (canvas.width  !== video.videoWidth)  canvas.width  = video.videoWidth;
      if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      fi++;
      if (fi % 2 === 0 && faceMeshRef.current) {
        try { await faceMeshRef.current.send({ image: video }); } catch {}
      }
      const cur = selectedRef.current;
      if (landmarksRef.current && cur) {
        try { 
          await draw3DOverlay(ctx, cur, landmarksRef.current, canvas.width, canvas.height);
          tickAnimation();
         } catch (e) { console.warn(e); }
      }
      setDebugMsg(landmarksRef.current ? "✅ Face detected" : "👤 Looking for face…");
      animFrameRef.current = requestAnimationFrame(loop);
    }

    const t = setTimeout(loop, 600);
    return () => { running = false; clearTimeout(t); cancelAnimationFrame(animFrameRef.current); landmarksRef.current = null; };
  }, [mode, faceMeshReady, tracking]);

  useEffect(() => {
    if (mode !== "upload" || !uploadedImg || faceMeshReady !== true) return;
    const img = new Image();
    img.onload = async () => {
      const canvas = canvasRef.current; if (!canvas) return;
      canvas.width = img.naturalWidth || 640; canvas.height = img.naturalHeight || 480;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      if (faceMeshRef.current) { try { await faceMeshRef.current.send({ image: img }); } catch {} }
      setTimeout(async () => {
        const cur = selectedRef.current;
        if (landmarksRef.current && cur && canvas) {
          ctx.drawImage(img, 0, 0);
          await draw3DOverlay(ctx, cur, landmarksRef.current, canvas.width, canvas.height);
        }
      }, 400);
    };
    img.src = uploadedImg;
  }, [uploadedImg, mode, faceMeshReady, selected]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setUploadedImg(ev.target.result);
    reader.readAsDataURL(file);
  };

  const generateAiAnalysis = async () => {
  if (!canvasRef.current || !selected) return;
  setAiLoading(true); setShowModal(true); setAiResult(null);
  try {
    const { data: analysis } = await axios.post("/api/ai/analyze", {
      productName:     selected.name,
      productBrand:    selected.brand,
      productCategory: selected.category,
    });

    // Capture your real snapshot
    const snapshot = canvasRef.current.toDataURL("image/jpeg", 0.95);

    // Enhance it with canvas filters (brightness, contrast, saturation)
    const enhanced = await enhanceSnapshot(canvasRef.current, selected.category);

    setAiResult({ ...analysis, snapshot, enhancedImage: enhanced });
  } catch (err) {
    setAiResult({ error: err.response?.data?.message || "Analysis failed." });
  } finally { setAiLoading(false); }
};

// Enhance your real photo with canvas filters
const enhanceSnapshot = (sourceCanvas, category) => {
  return new Promise((resolve) => {
    const out = document.createElement("canvas");
    out.width  = sourceCanvas.width;
    out.height = sourceCanvas.height;
    const ctx2 = out.getContext("2d");

    // Apply filter based on category
    const filters = {
      eyewear: "contrast(1.12) brightness(1.06) saturate(1.15)",
      hat:     "contrast(1.10) brightness(1.04) saturate(1.20)",
      jewelry: "contrast(1.08) brightness(1.10) saturate(1.25)",
      watch:   "contrast(1.15) brightness(1.05) saturate(1.10)",
    };
    ctx2.filter = filters[category] || "contrast(1.10) brightness(1.06) saturate(1.15)";
    ctx2.drawImage(sourceCanvas, 0, 0);

    // Add subtle vignette for fashion-photo feel
    ctx2.filter = "none";
    const vignette = ctx2.createRadialGradient(
      out.width/2, out.height/2, out.height * 0.35,
      out.width/2, out.height/2, out.height * 0.85
    );
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx2.fillStyle = vignette;
    ctx2.fillRect(0, 0, out.width, out.height);

    resolve(out.toDataURL("image/jpeg", 0.92));
  });
};

  const saveSnapshot = async () => {
    if (!canvasRef.current || !user || !selected) return;
    setSaving(true);
    try {
      await axios.post("/api/tryon/save", { productId: selected._id, imageBase64: canvasRef.current.toDataURL("image/png") });
      setSavedMsg("✅ Saved!"); setTimeout(() => setSavedMsg(""), 3000);
    } catch { setSavedMsg("❌ Save failed."); }
    finally { setSaving(false); }
  };

  const downloadSnapshot = () => {
    if (!canvasRef.current) return;
    const a = document.createElement("a");
    a.download = "my-look.png"; a.href = canvasRef.current.toDataURL("image/png"); a.click();
  };

  const verdictColor = (v) => v === "buy" ? "#00FFD1" : v === "maybe" ? "#FFD166" : "#ff6464";
  const verdictLabel = (v) => v === "buy" ? "✅ Buy It!" : v === "maybe" ? "🤔 Maybe" : "❌ Skip";

  return (
    <div style={{ display: "flex", height: "calc(100vh - 60px)", overflow: "hidden" }}>

      {/* Catalog */}
      <div style={{ width: 260, flexShrink: 0, borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.02)" }}>
        <div style={{ padding: "16px 16px 8px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>Products</div>
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCategory(c === "all" ? "" : c)} style={{
                padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 500,
                background: (category === c || (c === "all" && !category)) ? "var(--accent)" : "rgba(255,255,255,0.05)",
                color: (category === c || (c === "all" && !category)) ? "#0A0A0F" : "var(--muted)",
                border: "none", cursor: "pointer",
              }}>{c}</button>
            ))}
          </div>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "grid", gap: 10 }}>
          {loading && <p style={{ color: "var(--muted)", fontSize: 13, textAlign: "center", padding: 20 }}>Loading...</p>}
          {!loading && products.length === 0 && (
            <p style={{ color: "var(--muted)", fontSize: 12, textAlign: "center", padding: 20, lineHeight: 1.6 }}>
              No products yet.<br />Go to Home and click<br /><strong>"Seed Demo Products"</strong>.
            </p>
          )}
          {products.map(p => <ProductCard key={p._id} product={p} selected={selected?._id === p._id} onSelect={setSelected} />)}
        </div>
      </div>

      {/* Center */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, gap: 14, overflowY: "auto" }}>

        <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: 10, padding: 3, border: "1px solid var(--border)" }}>
          {["camera", "upload"].map(m => (
            <button key={m} onClick={() => { setMode(m); setTracking(false); setDebugMsg(""); }} style={{
              padding: "7px 20px", borderRadius: 7, fontSize: 13, fontWeight: 500,
              background: mode === m ? "var(--accent)" : "none",
              color: mode === m ? "#0A0A0F" : "var(--muted)",
              border: "none", cursor: "pointer",
            }}>{m === "camera" ? "📷 Camera" : "🖼 Upload"}</button>
          ))}
        </div>

        <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", background: "#111", width: 560, maxWidth: "100%" }}>
          {mode === "camera" && !tracking && (
            <Webcam ref={webcamRef} mirrored={false}
              style={{ display: "block", width: "100%", borderRadius: 16 }}
              videoConstraints={{ facingMode: "user", width: 640, height: 480 }}
              onUserMediaError={(e) => setDebugMsg("Camera error: " + e.message)}
            />
          )}
          {mode === "camera" && tracking && (
            <Webcam ref={webcamRef} mirrored={false} style={{ display: "none" }}
              videoConstraints={{ facingMode: "user", width: 640, height: 480 }}
            />
          )}
          {mode === "upload" && !uploadedImg && (
            <div style={{ height: 420, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, border: "2px dashed var(--border)", borderRadius: 16, color: "var(--muted)", fontSize: 14 }}>
              <span style={{ fontSize: 40 }}>📁</span>
              <span>Upload a photo to try on products</span>
              <label style={{ padding: "10px 24px", borderRadius: 10, background: "var(--accent)", color: "#0A0A0F", fontWeight: 600, cursor: "pointer", fontSize: 13 }}>
                Choose Photo
                <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: "none" }} />
              </label>
            </div>
          )}
          <canvas ref={canvasRef} style={{
            display: (tracking || (mode === "upload" && uploadedImg)) ? "block" : "none",
            width: "100%", borderRadius: 16,
          }} />

          {faceMeshReady !== true && (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, background: "rgba(10,10,15,0.88)", borderRadius: 16, minHeight: 300 }}>
              {faceMeshReady === "error" ? (
                <>
                  <span style={{ fontSize: 36 }}>❌</span>
                  <p style={{ color: "#ff8080", fontSize: 13, textAlign: "center", lineHeight: 1.8 }}>MediaPipe failed.<br />Use Chrome & check internet.</p>
                  <button onClick={() => window.location.reload()} style={{ padding: "9px 22px", borderRadius: 9, fontWeight: 600, fontSize: 13, background: "rgba(255,80,80,0.15)", color: "#ff8080", border: "1px solid rgba(255,80,80,0.3)", cursor: "pointer" }}>🔄 Retry</button>
                </>
              ) : (
                <>
                  <div style={{ width: 42, height: 42, borderRadius: "50%", border: "3px solid rgba(0,255,209,0.15)", borderTop: "3px solid #00FFD1", animation: "spin 1s linear infinite" }} />
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  <span style={{ color: "#00FFD1", fontFamily: "var(--font-mono)", fontSize: 13 }}>{loadingStatus}</span>
                  <span style={{ color: "var(--muted)", fontSize: 12 }}>First load ~6MB</span>
                </>
              )}
            </div>
          )}
        </div>

        {debugMsg && <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--muted)" }}>{debugMsg}</div>}

        {faceMeshReady === true && mode === "camera" && !tracking && (
          <div style={{ padding: "10px 20px", borderRadius: 10, fontSize: 13, background: "rgba(0,255,209,0.08)", border: "1px solid rgba(0,255,209,0.2)", color: "#00FFD1", textAlign: "center" }}>
            ✅ AI ready! {selected ? "Click ▶ Start Tracking" : "Select a product → then ▶ Start Tracking"}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          {mode === "camera" && (
            <button onClick={() => setTracking(t => !t)} disabled={faceMeshReady !== true} style={{
              padding: "10px 24px", borderRadius: 10, fontWeight: 600, fontSize: 13,
              background: tracking ? "rgba(255,100,100,0.15)" : "rgba(0,255,209,0.15)",
              color: tracking ? "#ff6464" : "#00FFD1",
              border: `1px solid ${tracking ? "rgba(255,100,100,0.3)" : "rgba(0,255,209,0.3)"}`,
              opacity: faceMeshReady !== true ? 0.4 : 1, cursor: faceMeshReady !== true ? "not-allowed" : "pointer",
            }}>{tracking ? "⏹ Stop Tracking" : "▶ Start Tracking"}</button>
          )}
          {mode === "upload" && (
            <label style={{ padding: "10px 24px", borderRadius: 10, fontWeight: 600, fontSize: 13, background: "rgba(0,255,209,0.1)", color: "#00FFD1", border: "1px solid rgba(0,255,209,0.3)", cursor: "pointer" }}>
              {uploadedImg ? "Change Photo" : "Choose Photo"}
              <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: "none" }} />
            </label>
          )}

          <button onClick={downloadSnapshot} style={{ padding: "10px 22px", borderRadius: 10, fontWeight: 600, fontSize: 13, background: "rgba(255,255,255,0.05)", color: "var(--text)", border: "1px solid var(--border)", cursor: "pointer" }}>⬇ Download</button>

          {selected && (tracking || (mode === "upload" && uploadedImg)) && (
            <button onClick={generateAiAnalysis} disabled={aiLoading} style={{
              padding: "10px 22px", borderRadius: 10, fontWeight: 600, fontSize: 13,
              background: "linear-gradient(135deg,rgba(255,107,255,0.2),rgba(0,255,209,0.2))",
              color: "#fff", border: "1px solid rgba(255,107,255,0.4)", cursor: "pointer",
            }}>✨ AI Analysis</button>
          )}

          {user && (
            <button onClick={saveSnapshot} disabled={saving} style={{ padding: "10px 22px", borderRadius: 10, fontWeight: 600, fontSize: 13, background: "rgba(255,107,255,0.1)", color: "#FF6BFF", border: "1px solid rgba(255,107,255,0.3)", cursor: "pointer" }}>
              {saving ? "Saving…" : "💾 Save Look"}
            </button>
          )}
        </div>
        {savedMsg && <div style={{ color: "#00FFD1", fontFamily: "var(--font-mono)", fontSize: 13 }}>{savedMsg}</div>}
      </div>

      {/* AI Modal */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 24 }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div style={{ background: "#0e0e16", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 20, padding: 28, maxWidth: 580, width: "100%", maxHeight: "88vh", overflowY: "auto", position: "relative" }}>
            <button onClick={() => setShowModal(false)} style={{ position: "absolute", top: 14, right: 16, background: "none", border: "none", color: "var(--muted)", fontSize: 22, cursor: "pointer" }}>✕</button>

            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4, letterSpacing: "-0.02em" }}>✨ AI Style Analysis</h3>
            <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 20 }}>{selected?.name} · {selected?.brand}</p>

            {aiLoading && (
              <div style={{ textAlign: "center", padding: "48px 0" }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", border: "3px solid rgba(255,107,255,0.2)", borderTop: "3px solid #FF6BFF", animation: "spin 1s linear infinite", margin: "0 auto 16px" }} />
                <p style={{ color: "var(--muted)", fontSize: 13 }}>Claude is analysing your look…</p>
              </div>
            )}

            {!aiLoading && aiResult && (
              <>
                {/* Snapshot */}
                {/* Try-on snapshot */}
{aiResult.snapshot && (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Your Try-On</div>
    <img src={aiResult.snapshot} alt="your look" style={{ width: "100%", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)" }} />
  </div>
)}

{/* AI Generated image */}
{/* YOUR enhanced try-on photo */}
{(aiResult.enhancedImage || aiResult.snapshot) && (
  <div style={{ marginBottom: 20 }}>
    <div style={{
      fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--muted)",
      marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.1em",
      display: "flex", alignItems: "center", gap: 8,
    }}>
      <span style={{ color: "#00FFD1" }}>●</span> Your Try-On — Enhanced
    </div>
    <div style={{ position: "relative", borderRadius: 12, overflow: "hidden" }}>
      <img
        src={aiResult.enhancedImage || aiResult.snapshot}
        alt="your look"
        style={{ width: "100%", display: "block", borderRadius: 12 }}
      />
      {/* Fashion overlay label */}
      <div style={{
        position: "absolute", bottom: 12, left: 12, right: 12,
        display: "flex", justifyContent: "space-between", alignItems: "flex-end",
      }}>
        <div style={{
          background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
          borderRadius: 8, padding: "6px 12px",
          fontFamily: "var(--font-mono)", fontSize: 11, color: "#fff",
        }}>
          {selected?.name}
        </div>
        <div style={{
          background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)",
          borderRadius: 8, padding: "6px 12px",
          fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)",
        }}>
          {selected?.brand}
        </div>
      </div>
    </div>
  </div>
)}

                {aiResult.error ? (
                  <p style={{ color: "#ff8080", fontSize: 13, lineHeight: 1.7 }}>{aiResult.error}</p>
                ) : (
                  <>
                    {/* Match score */}
                    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, padding: "16px 20px", background: "rgba(255,255,255,0.03)", borderRadius: 14, border: "1px solid rgba(255,255,255,0.07)" }}>
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 36, fontWeight: 700, color: "#00FFD1", lineHeight: 1 }}>{aiResult.matchScore}</div>
                        <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>/10</div>
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{aiResult.headline}</div>
                        <div style={{ display: "inline-block", padding: "3px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: `${verdictColor(aiResult.verdict)}22`, color: verdictColor(aiResult.verdict), border: `1px solid ${verdictColor(aiResult.verdict)}44` }}>
                          {verdictLabel(aiResult.verdict)}
                        </div>
                      </div>
                    </div>

                    {/* Style analysis */}
                    <p style={{ fontSize: 14, lineHeight: 1.75, color: "#C8C8D8", marginBottom: 18 }}>{aiResult.styleAnalysis}</p>

                    {/* Pros */}
                    {aiResult.pros?.length > 0 && (
                      <div style={{ marginBottom: 18 }}>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>What works</div>
                        {aiResult.pros.map((p, i) => (
                          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, fontSize: 14, color: "#C8C8D8" }}>
                            <span style={{ color: "#00FFD1", flexShrink: 0 }}>✓</span>{p}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Tip */}
                    {aiResult.tip && (
                      <div style={{ padding: "14px 18px", background: "rgba(255,107,255,0.06)", border: "1px solid rgba(255,107,255,0.2)", borderRadius: 12, fontSize: 13, color: "#FF6BFF", lineHeight: 1.65, marginBottom: 20 }}>
                        💡 {aiResult.tip}
                      </div>
                    )}
                  </>
                )}

                {/* Download button */}
                {aiResult.snapshot && (
                  <button onClick={() => {
                    const a = document.createElement("a");
                    a.download = `${selected?.name || "look"}.jpg`;
                    a.href = aiResult.aiImageUrl || aiResult.snapshot;
                    a.click();
                    }} style={{ width: "100%", padding: "12px", borderRadius: 10, fontWeight: 600, fontSize: 13, background: "rgba(0,255,209,0.1)", color: "#00FFD1", border: "1px solid rgba(0,255,209,0.3)", cursor: "pointer" }}>
                    ⬇ Download {aiResult.aiImageUrl ? "AI Image" : "Your Look"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}