import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.jsx";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate("/tryon");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 380, margin: "80px auto", padding: "0 24px" }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.03em" }}>Create account</h2>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>Start trying on products virtually, for free.</p>

      {error && <div style={{ background: "rgba(255,80,80,0.1)", border: "1px solid rgba(255,80,80,0.3)", borderRadius: 8, padding: "10px 14px", color: "#ff8080", fontSize: 13, marginBottom: 20 }}>{error}</div>}

      <form onSubmit={handle} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <input placeholder="Full name" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} required />
        <input type="email" placeholder="Email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} required />
        <input type="password" placeholder="Password (min 6 chars)" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} required minLength={6} />
        <button type="submit" disabled={loading} style={{
          padding: "12px", borderRadius: 10, background: "var(--accent)",
          color: "#0A0A0F", fontWeight: 700, fontSize: 14, border: "none", marginTop: 4,
        }}>{loading ? "Creating…" : "Create Account"}</button>
      </form>
      <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--muted)" }}>
        Already have an account? <Link to="/login" style={{ color: "var(--accent)" }}>Log in</Link>
      </p>
    </div>
  );
}
