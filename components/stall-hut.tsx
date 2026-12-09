import type { AppIcon } from "@/components/icons";

const AWNING = [0, 1, 2, 3, 4, 5, 6];

/** Drawn festival hut for the map card of a stall without a photo. Fixed colours, it is a picture. */
export function StallHut({ icon: Icon }: { icon: AppIcon | null }) {
  return (
    <svg viewBox="0 0 258 140" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <rect width="258" height="140" fill="var(--map-tile)" />
      <path d="M-4 18Q32 38 64 34M194 34Q226 38 262 18" fill="none" stroke="#fce9ff" strokeWidth="1" opacity="0.5" />
      <g fill="#fce9ff" opacity="0.9">
        <circle cx="18" cy="26" r="2.4" />
        <circle cx="46" cy="33" r="2.4" />
        <circle cx="212" cy="33" r="2.4" />
        <circle cx="240" cy="26" r="2.4" />
      </g>
      <rect y="124" width="258" height="16" fill="#0a0a0a" opacity="0.22" />
      <rect x="64" y="44" width="130" height="82" fill="#f3e3cf" />
      <rect x="64" y="98" width="130" height="28" fill="#ddbe97" />
      <path d="M64 107H194M64 116.5H194" stroke="#c7a479" strokeWidth="1.5" />
      <rect x="76" y="58" width="106" height="38" fill="#fff8ec" />
      {Icon ? <Icon size={34} color="#1f3a5f" x={112} y={62} /> : null}
      <rect x="58" y="94" width="142" height="6" fill="#8a5a34" />
      <path d="M46 44L74 18H184L212 44Z" fill="#8f2f0a" />
      {AWNING.map((stripe) => (
        <path
          key={stripe}
          d={`M${58 + stripe * 20.4} 44h20.4v12a10.2 10.2 0 0 1 -20.4 0z`}
          fill={stripe % 2 === 0 ? "#c2410c" : "#ffffff"}
        />
      ))}
    </svg>
  );
}
