const PETALS = 6;

export default function Flower({ open = 0.5, size = 24, tone = "var(--brand)", core = "var(--gold)", className = "" }) {
  const o = Math.min(1, Math.max(0, open));
  const scale = 0.46 + o * 0.54;

  // A day with nothing on it reads as a quiet seed, not a flower.
  if (o < 0.06) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true" style={{ display: "block" }}>
        <circle cx="20" cy="20" r="4" fill="none" stroke={tone} strokeWidth="2.2" opacity="0.22" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <g transform="translate(20 20)">
        {Array.from({ length: PETALS }).map((_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy={-8.6 * scale - 1.6}
            rx={3.1 * scale}
            ry={6.3 * scale}
            fill={tone}
            opacity={0.14 + o * 0.72}
            transform={`rotate(${(360 / PETALS) * i})`}
            style={{ transition: "all 420ms cubic-bezier(.2,.8,.2,1)" }}
          />
        ))}
        <circle r={1.4 + o * 2.3} fill={core} opacity={0.5 + o * 0.5} style={{ transition: "all 420ms" }} />
      </g>
    </svg>
  );
}
