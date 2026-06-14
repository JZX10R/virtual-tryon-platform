import { Link } from "react-router-dom";
import axios from "axios";

const features = [
  { icon: "📸", title: "Upload or Use Camera", desc: "Take a selfie or stream live from your webcam. No app download needed." },
  { icon: "🧠", title: "AI Face Detection", desc: "MediaPipe tracks 468 facial landmarks in real-time, right in your browser." },
  { icon: "✨", title: "Instant Overlay", desc: "Products snap precisely onto your face and track as you move." },
  { icon: "💾", title: "Save Your Looks", desc: "Download snapshots or save them to your profile to revisit later." },
];

export default function Home() {
  const seedProducts = async () => {
    try {
      await axios.post("/api/products/seed");
      alert("✅ Demo products seeded! Go to Try On.");
    } catch (e) {
      alert("Seed failed: " + e.message);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "60px 24px" }}>
      {/* Hero */}
      <div style={{ textAlign: "center", marginBottom: 64 }}>
        <div style={{
          display: "inline-block", padding: "5px 16px", borderRadius: 20,
          background: "rgba(0,255,209,0.1)", border: "1px solid rgba(0,255,209,0.3)",
          fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)",
          letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 24,
        }}>
          AI-Powered · In-Browser · No Plugins
        </div>
        <h1 style={{
          fontSize: "clamp(36px, 6vw, 64px)", fontWeight: 700,
          letterSpacing: "-0.04em", lineHeight: 1.1, marginBottom: 20,
        }}>
          Try Before<br />
          <span style={{ color: "var(--accent)" }}>You Buy</span>
        </h1>
        <p style={{ fontSize: 17, color: "var(--muted)", maxWidth: 480, margin: "0 auto 36px", lineHeight: 1.7 }}>
          See exactly how glasses, hats, and jewelry look on <em>you</em> — using your webcam or a photo. No guessing. No returns.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/tryon" style={{
            padding: "14px 32px", borderRadius: 12, background: "var(--accent)",
            color: "#0A0A0F", fontWeight: 700, fontSize: 15,
          }}>
            Start Trying On →
          </Link>
          <button onClick={seedProducts} style={{
            padding: "14px 24px", borderRadius: 12,
            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border)",
            color: "var(--muted)", fontWeight: 500, fontSize: 14,
          }}>
            Seed Demo Products
          </button>
        </div>
      </div>

      {/* Feature grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        {features.map((f) => (
          <div key={f.title} style={{
            background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)",
            borderRadius: 14, padding: "24px 20px",
          }}>
            <div style={{ fontSize: 28, marginBottom: 12 }}>{f.icon}</div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{f.title}</div>
            <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{f.desc}</div>
          </div>
        ))}
      </div>

      {/* Tech stack strip */}
      <div style={{
        marginTop: 48, padding: "20px 24px", borderRadius: 14,
        background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)",
        display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center",
      }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--muted)", marginRight: 8 }}>BUILT WITH</span>
        {["React.js", "Node.js", "MongoDB", "MediaPipe", "WebRTC", "Canvas API"].map(t => (
          <span key={t} style={{
            padding: "4px 12px", borderRadius: 20, fontSize: 12,
            background: "rgba(255,107,255,0.08)", border: "1px solid rgba(255,107,255,0.2)",
            color: "var(--accent2)", fontFamily: "var(--font-mono)",
          }}>{t}</span>
        ))}
      </div>
    </div>
  );
}
