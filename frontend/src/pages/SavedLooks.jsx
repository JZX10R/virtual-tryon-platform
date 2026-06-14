import { useEffect, useState } from "react";
import axios from "axios";

export default function SavedLooks() {
  const [looks, setLooks]   = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLooks = async () => {
    try {
      const { data } = await axios.get("/api/tryon/my");
      setLooks(data);
    } catch (e) {
      console.error(e);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchLooks(); }, []);

  const deleteLook = async (id) => {
    if (!confirm("Delete this look?")) return;
    await axios.delete(`/api/tryon/${id}`);
    setLooks(l => l.filter(x => x._id !== id));
  };

  const download = (url, name) => {
    const a = document.createElement("a");
    a.href = url; a.download = name || "look.png"; a.click();
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px" }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, letterSpacing: "-0.03em" }}>Saved Looks</h2>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>Your virtual try-on snapshots.</p>

      {loading && <p style={{ color: "var(--muted)" }}>Loading…</p>}
      {!loading && looks.length === 0 && (
        <div style={{
          textAlign: "center", padding: "60px 24px",
          border: "2px dashed var(--border)", borderRadius: 16, color: "var(--muted)",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📷</div>
          <p>No saved looks yet. Try something on and hit "Save Look"!</p>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
        {looks.map(look => (
          <div key={look._id} style={{
            background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)",
            borderRadius: 14, overflow: "hidden",
          }}>
            <img
              src={look.imageUrl}
              alt="look"
              style={{ width: "100%", aspectRatio: "4/3", objectFit: "cover", display: "block" }}
              onError={e => { e.target.src = "https://placehold.co/400x300/1a1a2e/888?text=No+Preview"; }}
            />
            <div style={{ padding: "12px 14px" }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>
                {look.product?.name || "Unknown product"}
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 12 }}>
                {new Date(look.createdAt).toLocaleDateString()}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => download(look.imageUrl, `look-${look._id}.png`)} style={{
                  flex: 1, padding: "7px", borderRadius: 8, fontSize: 12, fontWeight: 600,
                  background: "rgba(0,255,209,0.1)", color: "var(--accent)",
                  border: "1px solid rgba(0,255,209,0.3)",
                }}>⬇ Download</button>
                <button onClick={() => deleteLook(look._id)} style={{
                  padding: "7px 12px", borderRadius: 8, fontSize: 12,
                  background: "rgba(255,80,80,0.08)", color: "#ff8080",
                  border: "1px solid rgba(255,80,80,0.2)",
                }}>🗑</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
