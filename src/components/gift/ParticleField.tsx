"use client";

import type { ParticleStyle } from "@/lib/templates";

const GLYPHS: Record<ParticleStyle, string[]> = {
  hearts: ["❤", "♥", "♡"],
  stars: ["✦", "✧", "⋆"],
  confetti: ["▪", "●", "◆"],
  petals: ["❀", "✿", "·"],
  sparkles: ["✧", "✦", "·"],
  clouds: ["○", "✧", "☁"],
  fireworks: ["✦", "✴", "✺", "✧", "★"],
};

const FIREWORK_PALETTE = ["#F3D37E", "#E8C167", "#FFF3CF", "#E88B5A", "#D94A64"];

const SEEDS = [
  { left: 6, delay: 0, dur: 11, size: 15 },
  { left: 16, delay: 2.5, dur: 13, size: 12 },
  { left: 27, delay: 1.2, dur: 10, size: 16 },
  { left: 38, delay: 4.1, dur: 14, size: 13 },
  { left: 49, delay: 0.7, dur: 12, size: 14 },
  { left: 61, delay: 3.3, dur: 11.5, size: 12 },
  { left: 72, delay: 1.9, dur: 13.5, size: 16 },
  { left: 83, delay: 4.8, dur: 10.5, size: 13 },
  { left: 92, delay: 2.2, dur: 12.5, size: 14 },
];

export function ParticleField({
  style,
  color,
  intense = false,
}: {
  style: ParticleStyle;
  color: string;
  intense?: boolean;
}) {
  const glyphs = GLYPHS[style] || GLYPHS.hearts;
  const items = intense ? [...SEEDS, ...SEEDS.map((s) => ({ ...s, left: (s.left + 7) % 96, delay: s.delay + 1.1 }))] : SEEDS;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {items.map((p, idx) => (
        <span
          key={`${idx}-${p.left}`}
          className="animate-float-particle absolute bottom-0 select-none"
          style={{
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            color: style === "fireworks" ? FIREWORK_PALETTE[idx % FIREWORK_PALETTE.length] : color,
            opacity: intense ? 0.62 : style === "fireworks" ? 0.44 : 0.32,
            animationDelay: `${p.delay}s`,
            animationDuration: `${intense ? p.dur * 0.72 : p.dur}s`,
          }}
        >
          {glyphs[idx % glyphs.length]}
        </span>
      ))}
    </div>
  );
}
