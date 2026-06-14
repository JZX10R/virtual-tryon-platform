import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.jsx";

const s = {
  nav: {
    position: "sticky", top: 0, zIndex: 100,
    background: "rgba(10,10,15,0.85)", backdropFilter: "blur(12px)",
    borderBottom: "1px solid rgba(255,255,255,0.07)",
    padding: "0 32px", height: 60,
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  logo: {
    fontFamily: "var(--font-mono)", fontSize: 15, fontWeight: 700,
    color: "var(--accent)", letterSpacing: "-0.02em",
    display: "flex", alignItems: "center", gap: 8,
  },
  links: { display: "flex", alignItems: "center", gap: 6 },
  link: {
    padding: "7px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500,
    color: "var(--muted)", transition: "all 0.15s",
    background: "none", border: "none",
  },
  btn: {
    padding: "7px 18px", borderRadius: 8, fontSize: 13, fontWeight: 600,
    background: "var(--accent)", color: "#0A0A0F", border: "none",
    cursor: "pointer",
  },
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav style={s.nav}>
      <Link to="/" style={s.logo}>
        <span>👁️</span> VirtualFit
      </Link>
      <div style={s.links}>
        <Link to="/tryon" style={{ ...s.link, color: "var(--text)" }}>Try On</Link>
        {user && <Link to="/saved" style={s.link}>Saved Looks</Link>}
        {user
          ? <button style={s.link} onClick={() => { logout(); navigate("/"); }}>Logout</button>
          : <>
              <Link to="/login"    style={s.link}>Login</Link>
              <Link to="/register" style={s.btn}>Sign Up</Link>
            </>
        }
      </div>
    </nav>
  );
}
