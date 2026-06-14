import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/tryon");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 380, margin: "80px auto", padding: "0 24px" }}>
      <h2 style={{ fontSize: 26, fontWeight: 700, marginBottom: 8, letterSpacing: "-0.03em" }}>Welcome back</h2>
      <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 32 }}>Log in to save and revisit your looks.</p>

      {error && <div style={{ background: "rgba(255,80,80,0.1)", border: "1px solid rgba(255,80,80,0.3)", borderRadius: 8, padding: "10px 14px", color: "#ff8080", fontSize: 13, marginBottom: 20 }}>{error}</div>}

      <form onSubmit={handle} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <input type="email" placeholder="Email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} required />
        <input type="password" placeholder="Password" value={form.password} onChange={e => setForm(f => ({...f, password: e.target.value}))} required />
        <button type="submit" disabled={loading} style={{
          padding: "12px", borderRadius: 10, background: "var(--accent)",
          color: "#0A0A0F", fontWeight: 700, fontSize: 14, border: "none", marginTop: 4,
        }}>{loading ? "Logging in…" : "Log In"}</button>
      </form>
      <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--muted)" }}>
        No account? <Link to="/register" style={{ color: "var(--accent)" }}>Sign up</Link>
      </p>
    </div>
  );
}
