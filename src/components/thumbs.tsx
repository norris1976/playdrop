"use client";

import { useEffect, useId, useRef, type RefObject } from "react";

function usePauseSvg(ref: RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const svg = ref.current;
    if (!svg || typeof svg.pauseAnimations !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (media.matches) svg.pauseAnimations();
      else svg.unpauseAnimations();
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [ref]);
}

function SkimScene({ rich = false }: { rich?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  usePauseSvg(ref);
  if (rich) {
    return (
      <svg ref={ref} viewBox="0 0 640 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sunset skip: a stone hopping across a teal lake">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFE7B0" />
            <stop offset="0.45" stopColor="#FFB36B" />
            <stop offset="1" stopColor="#FF8A3D" />
          </linearGradient>
          <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#148C8C" />
            <stop offset="1" stopColor="#0B5E66" />
          </linearGradient>
        </defs>
        <rect width="640" height="400" fill={`url(#${uid}-sky)`} />
        <g className="cloud-a" fill="#FFFDF6" opacity="0.9">
          <ellipse cx="90" cy="58" rx="46" ry="18" />
          <ellipse cx="128" cy="52" rx="28" ry="16" />
        </g>
        <g className="cloud-b" fill="#FFFDF6" opacity="0.75">
          <ellipse cx="430" cy="86" rx="54" ry="18" />
          <ellipse cx="478" cy="78" rx="30" ry="14" />
        </g>
        <g className="sun-pulse">
          <circle cx="430" cy="78" r="40" fill="#FFE066" stroke="#1B1530" strokeWidth="4" />
          <circle cx="430" cy="78" r="16" fill="#FFD23F" />
        </g>
        <path d="M0 188 C80 150 140 210 220 176 C300 142 360 200 460 168 C530 148 580 180 640 160 L640 210 L0 210 Z" fill="#E98A4A" />
        <path d="M0 210 C90 186 150 230 240 206 C330 182 390 228 480 202 C540 186 590 214 640 198 L640 236 L0 236 Z" fill="#C96A3A" />
        <rect y="214" width="640" height="186" fill={`url(#${uid}-water)`} />
        <g className="wave-scroll" fill="none" stroke="#083E46" strokeWidth="3" strokeLinecap="round" opacity="0.55">
          <path d="M-40 250 q24 -10 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0" />
          <path d="M-40 292 q24 -8 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0" />
          <path d="M-16 334 q24 -10 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0" />
        </g>
        <path d="M70 300 C150 150 210 320 300 240 C390 160 450 310 560 250" fill="none" stroke="#FFE066" strokeWidth="4" strokeDasharray="3 12" strokeLinecap="round" />
        <ellipse className="ripple-ring" cx="230" cy="268" rx="28" ry="9" fill="none" stroke="#FFFDF6" strokeWidth="3" />
        <ellipse className="ripple-ring" cx="360" cy="292" rx="34" ry="10" fill="none" stroke="#FFFDF6" strokeWidth="3" style={{ animationDelay: "0.7s" }} />
        <ellipse className="ripple-ring" cx="490" cy="270" rx="26" ry="8" fill="none" stroke="#FFFDF6" strokeWidth="3" style={{ animationDelay: "1.3s" }} />
        <g className="splash" style={{ animationDelay: "0.2s" }}>
          <circle cx="248" cy="250" r="4" fill="#FFFDF6" opacity="0.85" />
          <circle cx="262" cy="242" r="3" fill="#FFE066" opacity="0.85" />
        </g>
        <g className="splash" style={{ animationDelay: "1s" }}>
          <circle cx="392" cy="274" r="4" fill="#FFFDF6" opacity="0.85" />
          <circle cx="404" cy="264" r="3" fill="#4CC9F0" opacity="0.9" />
        </g>
        <g className="bob">
          <circle cx="150" cy="318" r="14" fill="#FFE066" stroke="#1B1530" strokeWidth="3" />
          <rect x="136" y="314" width="28" height="8" fill="#FF4D8D" stroke="#1B1530" strokeWidth="2" />
        </g>
        <g className="bob" style={{ animationDelay: "0.4s" }}>
          <ellipse cx="430" cy="340" rx="22" ry="10" fill="#FFE066" stroke="#1B1530" strokeWidth="3" />
          <circle cx="448" cy="330" r="8" fill="#FFE066" stroke="#1B1530" strokeWidth="3" />
          <path d="M456 330 l12 4 l-12 4 z" fill="#FF8A3D" stroke="#1B1530" strokeWidth="2" />
        </g>
        <g>
          <circle r="9" fill="#1B1530" stroke="#FFFDF6" strokeWidth="2">
            <animateMotion dur="3.6s" repeatCount="indefinite" path="M70,300 C150,150 210,320 300,240 C390,160 450,310 560,250" />
          </circle>
        </g>
      </svg>
    );
  }
  return (
    <svg ref={ref} viewBox="0 0 320 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Sunset skip: a stone hopping across teal water">
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE7B0" />
          <stop offset="1" stopColor="#FFB36B" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${uid}-sky)`} />
      <circle className="sun-pulse" cx="262" cy="36" r="18" fill="#FFE066" stroke="#1B1530" strokeWidth="3" />
      <path d="M0 78 C50 62 90 96 140 78 C190 60 230 96 320 70 L320 92 L0 92 Z" fill="#E98A4A" />
      <path d="M0 92 C60 80 100 108 160 92 C220 76 250 104 320 90 L320 108 L0 108 Z" fill="#C96A3A" />
      <rect y="96" width="320" height="84" fill="#148C8C" />
      <rect y="140" width="320" height="40" fill="#0B5E66" />
      <g className="wave-scroll" fill="none" stroke="#083E46" strokeWidth="2" strokeLinecap="round">
        <path d="M-20 118 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" />
        <path d="M-20 142 q12 -5 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0" />
      </g>
      <path d="M28 150 C70 78 110 150 150 112 C190 74 220 146 292 108" fill="none" stroke="#FFE066" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
      <ellipse className="ripple-ring" cx="118" cy="128" rx="16" ry="5" fill="none" stroke="#FFFDF6" strokeWidth="2" />
      <ellipse className="ripple-ring" cx="196" cy="138" rx="18" ry="6" fill="none" stroke="#FFFDF6" strokeWidth="2" style={{ animationDelay: "0.8s" }} />
      <g className="bob">
        <circle cx="64" cy="156" r="8" fill="#FFE066" stroke="#1B1530" strokeWidth="2" />
        <rect x="56" y="153" width="16" height="5" fill="#FF4D8D" />
      </g>
      <g className="bob" style={{ animationDelay: "0.35s" }}>
        <ellipse cx="236" cy="160" rx="12" ry="6" fill="#FFE066" stroke="#1B1530" strokeWidth="2" />
        <circle cx="246" cy="154" r="4.5" fill="#FFE066" stroke="#1B1530" strokeWidth="2" />
      </g>
      <circle r="5.5" fill="#1B1530">
        <animateMotion dur="3.4s" repeatCount="indefinite" path="M28,150 C70,78 110,150 150,112 C190,74 220,146 292,108" />
      </circle>
    </svg>
  );
}

function OneCutScene() {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  usePauseSvg(ref);
  return (
    <svg ref={ref} viewBox="0 0 320 180" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Clean slice: one cut splitting a shape in half">
      <defs>
        <pattern id={`${uid}-dots`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="1.4" cy="1.4" r="1.15" fill="#1B1530" opacity="0.16" />
        </pattern>
      </defs>
      <rect width="320" height="180" fill="#FFF1DC" />
      <rect width="320" height="180" fill={`url(#${uid}-dots)`} />
      <g className="cut-left">
        <polygon points="78,122 112,48 168,72 176,108 132,142" fill="#FF5A36" stroke="#1B1530" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <g className="cut-right">
        <polygon points="168,72 214,44 256,90 230,140 176,108" fill="#2EC4B6" stroke="#1B1530" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <line className="cut-sweep" x1="154" y1="24" x2="198" y2="162" stroke="#7B5CFF" strokeWidth="10" strokeLinecap="round" opacity="0.35" />
      <line className="cut-sweep" x1="154" y1="24" x2="198" y2="162" stroke="#7B5CFF" strokeWidth="4" strokeLinecap="round" />
      <g>
        <animateMotion dur="3.8s" repeatCount="indefinite" path="M154,24 L198,162" rotate="auto" />
        <circle cx="-7" cy="-5" r="5" fill="#FFFDF6" stroke="#1B1530" strokeWidth="2" />
        <circle cx="-7" cy="5" r="5" fill="#FFFDF6" stroke="#1B1530" strokeWidth="2" />
        <path d="M-3 0 L12 -2 M-3 0 L12 2" fill="none" stroke="#1B1530" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g className="cut-sticker" opacity="1">
        <g transform="rotate(-6 255 30)">
          <rect x="214" y="16" width="82" height="28" rx="8" fill="#FFD23F" stroke="#1B1530" strokeWidth="3" />
          <text x="255" y="35" textAnchor="middle" fill="#1B1530" fontFamily="Nunito, sans-serif" fontSize="13" fontWeight="800">
            50 / 50
          </text>
        </g>
      </g>
    </svg>
  );
}

function NightScene({ rich = false }: { rich?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  usePauseSvg(ref);
  const width = rich ? 640 : 320;
  const height = rich ? 400 : 180;
  const s = rich ? 2 : 1;
  const origin = rich ? "156px 216px" : "78px 108px";
  return (
    <svg ref={ref} viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Harbour sweep: a lighthouse beam lighting the boats">
      <rect width={width} height={height} fill="#0E1430" />
      {rich ? (
        <>
          <circle cx="80" cy="40" r="1.4" fill="#FFFDF6" />
          <circle cx="140" cy="70" r="1.2" fill="#FFFDF6" />
          <circle cx="230" cy="36" r="1.5" fill="#FFFDF6" />
          <circle cx="300" cy="84" r="1.2" fill="#FFFDF6" />
          <circle cx="420" cy="48" r="1.6" fill="#FFFDF6" />
          <circle cx="520" cy="90" r="1.2" fill="#FFFDF6" />
          <circle cx="560" cy="120" r="2.2" fill="#FFE066" />
          <circle cx="500" cy="64" r="28" fill="#FFF3D6" />
          <circle cx="512" cy="56" r="22" fill="#0E1430" />
        </>
      ) : (
        <>
          <circle cx="40" cy="22" r="1.1" fill="#FFFDF6" />
          <circle cx="120" cy="40" r="1.2" fill="#FFFDF6" />
          <circle cx="188" cy="18" r="1" fill="#FFFDF6" />
          <circle cx="250" cy="48" r="1.3" fill="#FFFDF6" />
          <circle cx="286" cy="28" r="11" fill="#FFF3D6" />
          <circle cx="292" cy="24" r="9" fill="#0E1430" />
        </>
      )}
      <path d={`M0 ${128 * s} L${48 * s} ${96 * s} L${92 * s} ${128 * s} L${92 * s} ${height} L0 ${height} Z`} fill="#241B3A" />
      <rect x={58 * s} y={78 * s} width={16 * s} height={36 * s} fill="#FFFDF6" stroke="#1B1530" strokeWidth={2 * s} />
      <polygon points={`${54 * s},${78 * s} ${66 * s},${64 * s} ${78 * s},${78 * s}`} fill="#FFD166" stroke="#1B1530" strokeWidth={2 * s} />
      <rect x={62 * s} y={70 * s} width={8 * s} height={6 * s} fill="#FFD166" stroke="#1B1530" strokeWidth={1.5 * s} />
      <g
        className="beam"
        style={{ transformOrigin: origin, transformBox: "view-box", transform: "rotate(-10deg)" }}
      >
        <polygon points={`${74 * s},${86 * s} ${210 * s},${28 * s} ${250 * s},${78 * s}`} fill="#FFD166" opacity="0.38" />
      </g>
      <g className="bob boat-a">
        <ellipse cx={150 * s} cy={118 * s} rx={16 * s} ry={6 * s} fill="#5EEAD4" stroke="#1B1530" strokeWidth={2 * s} />
        <path d={`M${150 * s} ${112 * s} l${10 * s} ${6 * s} l${-10 * s} ${4 * s} z`} fill="#FFFDF6" stroke="#1B1530" strokeWidth={1.5 * s} />
      </g>
      <g className="bob boat-b" style={{ animationDelay: "0.3s" }}>
        <ellipse cx={210 * s} cy={132 * s} rx={18 * s} ry={6 * s} fill="#5EEAD4" stroke="#1B1530" strokeWidth={2 * s} />
        <rect x={206 * s} y={120 * s} width={3 * s} height={12 * s} fill="#FFFDF6" />
      </g>
      <g className="bob boat-c" style={{ animationDelay: "0.6s" }}>
        <ellipse cx={258 * s} cy={112 * s} rx={14 * s} ry={5 * s} fill="#5EEAD4" stroke="#1B1530" strokeWidth={2 * s} />
      </g>
      <path d={`M${236 * s} ${150 * s} l${16 * s} ${18 * s} l${-28 * s} ${4 * s} z`} fill="#FF6B6B" stroke="#1B1530" strokeWidth={2 * s} />
      <g className="wave-shimmer" fill="none" stroke="#5EEAD4" strokeWidth={2 * s} opacity="0.7" strokeLinecap="round">
        <path d={`M${-20 * s} ${158 * s} q${16 * s} -6 ${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0`} />
        <path d={`M${-8 * s} ${170 * s} q${16 * s} -5 ${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0 t${32 * s} 0`} />
      </g>
    </svg>
  );
}

function SugarScene({ rich = false }: { rich?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  usePauseSvg(ref);
  const width = rich ? 640 : 320;
  const height = rich ? 400 : 180;
  const s = rich ? 2 : 1;
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Candy highway: a gumdrop car drifting through peppermint gates"
    >
      <rect width={width} height={height} fill="#FF6BA8" />
      <ellipse cx={70 * s} cy={28 * s} rx={36 * s} ry={12 * s} fill="#FFF3D6" opacity="0.7" />
      <ellipse cx={250 * s} cy={22 * s} rx={42 * s} ry={14 * s} fill="#FFF3D6" opacity="0.55" />
      <path
        d={`M${118 * s} ${height} L${150 * s} ${78 * s} L${170 * s} ${78 * s} L${202 * s} ${height} Z`}
        fill="#3A2A4A"
      />
      <path
        d={`M${150 * s} ${78 * s} L${154 * s} ${78 * s} L${162 * s} ${height} L${158 * s} ${height} Z`}
        fill="#FFD23F"
      />
      <path d={`M${118 * s} ${height} L${150 * s} ${78 * s}`} stroke="#FF8FB8" strokeWidth={4 * s} />
      <path d={`M${202 * s} ${height} L${170 * s} ${78 * s}`} stroke="#FF8FB8" strokeWidth={4 * s} />
      <g className="bob">
        <rect x={148 * s} y={118 * s} width={28 * s} height={18 * s} rx={5 * s} fill="#FFD23F" stroke="#1B1530" strokeWidth={2 * s} />
        <rect x={154 * s} y={122 * s} width={16 * s} height={6 * s} rx={2 * s} fill="#4CC9F0" />
        <circle cx={154 * s} cy={138 * s} r={3.2 * s} fill="#1B1530" />
        <circle cx={170 * s} cy={138 * s} r={3.2 * s} fill="#1B1530" />
      </g>
      <rect x={132 * s} y={92 * s} width={8 * s} height={16 * s} fill="#FF4D8D" stroke="#1B1530" strokeWidth={1.6 * s} />
      <rect x={184 * s} y={92 * s} width={8 * s} height={16 * s} fill="#FF4D8D" stroke="#1B1530" strokeWidth={1.6 * s} />
      <rect x={140 * s} y={90 * s} width={44 * s} height={6 * s} fill="#FFFDF6" stroke="#1B1530" strokeWidth={1.6 * s} />
      <circle cx={96 * s} cy={150 * s} r={5 * s} fill="#3DDC97" stroke="#1B1530" strokeWidth={1.6 * s} />
      <circle cx={230 * s} cy={142 * s} r={5 * s} fill="#FFD23F" stroke="#1B1530" strokeWidth={1.6 * s} />
      <circle cx={248 * s} cy={158 * s} r={4 * s} fill="#7B5CFF" stroke="#1B1530" strokeWidth={1.6 * s} />
    </svg>
  );
}

export function GameThumb({ slug, rich = false }: { slug: string; rich?: boolean }) {
  if (slug === "skim") return <SkimScene rich={rich} />;
  if (slug === "one-cut") return <OneCutScene />;
  if (slug === "night-signal") return <NightScene rich={rich} />;
  if (slug === "sugarline") return <SugarScene rich={rich} />;
  return (
    <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
      <rect width="320" height="180" fill="#FFF3D6" />
      <circle cx="160" cy="90" r="28" fill="#FF4D8D" stroke="#1B1530" strokeWidth="3" />
    </svg>
  );
}

export function HeroLake() {
  return <SkimScene rich />;
}
