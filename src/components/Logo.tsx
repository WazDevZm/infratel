// The brand gradient, defined once in the root layout. (A gradient defined
// inside an SVG that is hidden on some screens would vanish everywhere.)
export function BrandDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <defs>
        <linearGradient id="th-g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7C5CFF" />
          <stop offset="0.6" stopColor="#9B6BFF" />
          <stop offset="1" stopColor="#FF8A3D" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Thandiza mark: a speech bubble (someone asking for help) holding
// an AI spark (Nzeru answering), on a violet→copper gradient tile.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <rect width="64" height="64" rx="16" fill="url(#th-g)" />
      <path
        d="M16 22c0-4.4 3.6-8 8-8h16c4.4 0 8 3.6 8 8v12c0 4.4-3.6 8-8 8h-9l-8.5 7.2c-.9.8-2.5.1-2.5-1.1V42c-2.4-1.4-4-4-4-7V22z"
        fill="white"
      />
      <path
        d="M32 19.5l2.3 6.2 6.2 2.3-6.2 2.3L32 36.5l-2.3-6.2-6.2-2.3 6.2-2.3L32 19.5z"
        fill="url(#th-g)"
      />
    </svg>
  );
}

export function Logo({ size = 32, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      {showText && (
        <span className="text-[1.15rem] font-semibold tracking-tight text-white">
          thandiza<span className="text-copper">.</span>
        </span>
      )}
    </span>
  );
}

// The AI agent's avatar — used anywhere Nzeru "speaks".
export function NzeruMark({ size = 24 }: { size?: number }) {
  return (
    <span
      className="inline-grid place-items-center rounded-full bg-gradient-to-br from-violet-brand to-copper"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="white" aria-hidden>
        <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2z" />
      </svg>
    </span>
  );
}
