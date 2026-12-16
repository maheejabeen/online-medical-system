// Original SVG illustration (no external image = never a broken link).
export function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 440" role="img" aria-label="Illustration of a doctor holding a tablet next to a calendar">
      <defs>
        <linearGradient id="hg-bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#E6D5C1" />
          <stop offset="1" stopColor="#D9C2A7" />
        </linearGradient>
      </defs>
      <rect x="30" y="40" width="420" height="380" rx="48" fill="url(#hg-bg)" />
      {/* calendar card */}
      <g transform="translate(270 80)">
        <rect width="150" height="140" rx="18" fill="#FFFDF9" />
        <rect width="150" height="34" rx="18" fill="#A67C52" />
        <rect y="20" width="150" height="14" fill="#A67C52" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => (
          <rect key={`${r}-${c}`} x={14 + c * 26} y={48 + r * 22} width="18" height="14" rx="4" fill={r === 1 && c === 2 ? '#6B4E3D' : '#EFE1D0'} />
        )))}
      </g>
      {/* doctor body */}
      <path d="M120 420c0-86 40-150 110-150s110 64 110 150z" fill="#FFFDF9" />
      <path d="M200 280l30 52 30-52" fill="none" stroke="#E2D2BF" strokeWidth="4" />
      <path d="M150 330c8 30 30 48 46 52" fill="none" stroke="#6B4E3D" strokeWidth="6" strokeLinecap="round" />
      <circle cx="198" cy="386" r="12" fill="#A67C52" />
      {/* neck + head */}
      <rect x="214" y="236" width="32" height="40" rx="12" fill="#C9936A" />
      <circle cx="230" cy="200" r="52" fill="#D9A47C" />
      <path d="M178 196c0-40 24-62 54-62 34 0 54 24 52 60-14-20-38-28-62-26-20 2-34 12-44 28z" fill="#4A3427" />
      <circle cx="212" cy="206" r="4" fill="#4A3427" />
      <circle cx="248" cy="206" r="4" fill="#4A3427" />
      <path d="M216 226q14 10 28 0" fill="none" stroke="#4A3427" strokeWidth="4" strokeLinecap="round" />
      {/* tablet */}
      <g transform="rotate(-8 300 340)">
        <rect x="262" y="300" width="96" height="120" rx="12" fill="#6B4E3D" />
        <rect x="270" y="310" width="80" height="96" rx="6" fill="#F3E9DD" />
        <path d="M280 360h14l6-16 10 30 8-20h22" fill="none" stroke="#A67C52" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      </g>
      {/* plus badge */}
      <g transform="translate(70 90)">
        <circle r="34" cx="34" cy="34" fill="#6B4E3D" />
        <path d="M28 18h12v10h10v12H40v10H28V40H18V28h10z" fill="#F3E9DD" />
      </g>
      {/* leaves */}
      <path d="M60 380c30-40 60-50 80-48-14 26-40 46-80 48z" fill="#7D9B76" opacity="0.8" />
      <path d="M418 330c-20-30-44-40-62-38 10 22 32 38 62 38z" fill="#7D9B76" opacity="0.6" />
    </svg>
  );
}
