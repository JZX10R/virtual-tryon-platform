export default function ProductCard({ product, selected, onSelect }) {
  return (
    <div
      onClick={() => onSelect(product)}
      style={{
        background: selected ? "rgba(0,255,209,0.08)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${selected ? "rgba(0,255,209,0.4)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 12, padding: 12, cursor: "pointer",
        transition: "all 0.2s",
        boxShadow: selected ? "0 0 20px rgba(0,255,209,0.1)" : "none",
      }}
    >
      <img
        src={product.imageUrl}
        alt={product.name}
        style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 8, marginBottom: 10 }}
        onError={(e) => { e.target.src = "https://placehold.co/200x200/1a1a2e/888?text=Product"; }}
      />
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{product.name}</div>
      <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>{product.brand}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--accent)", fontFamily: "var(--font-mono)" }}>
          ${product.price}
        </span>
        {selected && (
          <span style={{
            fontSize: 10, background: "var(--accent)", color: "#0A0A0F",
            padding: "2px 8px", borderRadius: 20, fontWeight: 700,
          }}>ON</span>
        )}
      </div>
    </div>
  );
}
