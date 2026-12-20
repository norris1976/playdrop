export function SkimThumb() {
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" role="img" aria-label="Dawn lake with a skipping stone">
      <rect width="320" height="180" fill="#F6C7A1" />
      <rect y="78" width="320" height="102" fill="#1F6F78" />
      <rect y="78" width="320" height="28" fill="#0F3D47" opacity="0.25" />
      <circle cx="250" cy="42" r="18" fill="#F28C6B" />
      <path d="M40 150 C90 70 120 150 160 120 C200 90 230 150 280 130" fill="none" stroke="#E9B44C" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <circle cx="78" cy="118" r="6" fill="#171A1D" />
      <ellipse cx="210" cy="128" rx="16" ry="6" fill="#3E7A55" />
      <ellipse cx="150" cy="146" rx="10" ry="5" fill="#E9B44C" />
      <circle cx="150" cy="146" r="4" fill="#F28C6B" />
    </svg>
  );
}

export function OneCutThumb() {
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" role="img" aria-label="A terracotta shape split by one cut">
      <rect width="320" height="180" fill="#FAF6EE" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={`v${i}`} x1={20 + i * 40} y1="0" x2={20 + i * 40} y2="180" stroke="#171A1D" strokeOpacity="0.08" />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={16 + i * 38} x2="320" y2={16 + i * 38} stroke="#171A1D" strokeOpacity="0.08" />
      ))}
      <polygon points="70,120 110,48 168,70 190,40 250,78 230,132 150,140" fill="#D95D39" stroke="#171A1D" strokeWidth="3" />
      <polygon points="168,70 190,40 250,78 214,96" fill="#2B594B" stroke="#171A1D" strokeWidth="3" />
      <line x1="150" y1="28" x2="230" y2="150" stroke="#171A1D" strokeWidth="2" strokeDasharray="5 5" />
    </svg>
  );
}

export function NightThumb() {
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" role="img" aria-label="A lighthouse beam across a night harbour">
      <rect width="320" height="180" fill="#0B1724" />
      <g stroke="#EDE6D6" strokeOpacity="0.15">
        {Array.from({ length: 6 }, (_, i) => (
          <line key={i} x1={40 + i * 48} y1="16" x2={40 + i * 48} y2="164" />
        ))}
        {Array.from({ length: 4 }, (_, i) => (
          <line key={`r${i}`} x1="24" y1={30 + i * 40} x2="300" y2={30 + i * 40} />
        ))}
      </g>
      <polygon points="78,132 150,40 168,132" fill="#F6C667" opacity="0.35" />
      <line x1="78" y1="132" x2="168" y2="48" stroke="#F6C667" strokeWidth="3" />
      <rect x="64" y="108" width="18" height="40" fill="#EDE6D6" />
      <polygon points="62,108 73,96 84,108" fill="#F6C667" />
      <ellipse cx="196" cy="78" rx="16" ry="6" fill="#EDE6D6" />
      <path d="M196 78 L196 66 L208 74 Z" fill="#5EEAD4" />
      <path d="M250 120 l8 16 l-16 4 l6-12 z" fill="#F26D5B" />
    </svg>
  );
}

export function GameThumb({ slug }: { slug: string }) {
  if (slug === "skim") return <SkimThumb />;
  if (slug === "one-cut") return <OneCutThumb />;
  if (slug === "night-signal") return <NightThumb />;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
      <rect width="320" height="180" fill="#E7E1D6" />
    </svg>
  );
}

export function HeroLake() {
  return (
    <svg viewBox="0 0 640 460" className="h-full w-full" role="img" aria-label="Animated stone skipping across the SKIM lake">
      <rect width="640" height="460" fill="#F6C7A1" />
      <rect y="210" width="640" height="250" fill="#1F6F78" />
      <rect y="210" width="640" height="70" fill="#0F3D47" opacity="0.28" />
      <circle cx="520" cy="78" r="36" fill="#F28C6B" />
      <path d="M0 200 C80 160 120 230 200 190 C280 150 320 220 420 180 C500 150 560 200 640 170 L640 210 L0 210 Z" fill="#E7B08A" />
      <path d="M40 300 C140 150 190 320 280 250 C370 180 420 320 520 270 C580 240 600 300 620 280" fill="none" stroke="#E9B44C" strokeWidth="4" strokeDasharray="3 10" strokeLinecap="round" />
      <ellipse cx="250" cy="292" rx="28" ry="9" fill="none" stroke="#FBEEDC" strokeWidth="2" className="ripple-ring" />
      <ellipse cx="390" cy="276" rx="22" ry="7" fill="none" stroke="#FBEEDC" strokeWidth="2" className="ripple-ring" style={{ animationDelay: "0.8s" }} />
      <ellipse cx="470" cy="300" rx="34" ry="10" fill="#2F6A4E" />
      <ellipse cx="180" cy="340" rx="16" ry="8" fill="#E9B44C" />
      <circle cx="180" cy="340" r="6" fill="#F28C6B" />
      <g>
        <ellipse cx="120" cy="250" rx="11" ry="11" fill="#171A1D">
          <animateMotion dur="3.6s" repeatCount="indefinite" path="M0,40 C70,-90 110,70 190,10 C270,-50 310,70 400,20" />
        </ellipse>
      </g>
    </svg>
  );
}
