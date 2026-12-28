"use client";

import { useEffect, useRef } from "react";

interface NewYearBackdropProps {
  contained?: boolean;
  intense?: boolean;
  burstSignal?: number;
  hasTopBanner?: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  tint: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
  twinkle: boolean;
}

interface Shell {
  x: number;
  y: number;
  targetY: number;
  vy: number;
  color: string;
}

const FIREWORK_COLORS = [
  "#F7DC8C", // Champagne gold
  "#FFF4D1", // Warm starlight pearl
  "#E8B858", // Burnished gold
  "#F4A67A", // Rose-amber
  "#E0526F", // Ruby spark
];

const STAR_TINTS = ["#FFF7E0", "#F3D37E", "#D8E4FF", "#FBE4C0"];

const FAIRY_BULBS_TOP = [
  { left: 5, top: 14 },
  { left: 14, top: 38 },
  { left: 24, top: 54 },
  { left: 35, top: 60 },
  { left: 46, top: 50 },
  { left: 56, top: 34 },
  { left: 66, top: 48 },
  { left: 76, top: 58 },
  { left: 86, top: 46 },
  { left: 95, top: 18 },
];

const FAIRY_BULBS_SECONDARY = [
  { left: 9, top: 32 },
  { left: 20, top: 62 },
  { left: 32, top: 76 },
  { left: 45, top: 68 },
  { left: 58, top: 50 },
  { left: 71, top: 70 },
  { left: 83, top: 64 },
  { left: 92, top: 38 },
];

export function NewYearBackdrop({
  contained = false,
  intense = false,
  burstSignal = 0,
  hasTopBanner = false,
}: NewYearBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerSalvoRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (burstSignal > 0) {
      triggerSalvoRef.current?.();
    }
  }, [burstSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars: Star[] = [];
    const sparks: Spark[] = [];
    const shells: Shell[] = [];
    let rafId = 0;
    let lastTime = 0;
    let launchCooldown = intense ? 0.45 : 1.4;

    const seedStars = (w: number, h: number) => {
      const count = Math.min(85, Math.max(36, Math.floor((w * h) / 14000)));
      stars = Array.from({ length: count }, (_, i) => ({
        x: ((i * 97.3 + (i % 7) * 41) % 100) * 0.01 * w,
        y: ((i * 53.7 + (i % 5) * 29) % 100) * 0.01 * h * 0.85,
        r: (i % 4 === 0 ? 1.7 : i % 2 === 0 ? 1.15 : 0.8),
        phase: (i * 1.17) % (Math.PI * 2),
        speed: 0.7 + (i % 5) * 0.35,
        tint: STAR_TINTS[i % STAR_TINTS.length],
      }));
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, Math.round(rect.width || window.innerWidth));
      height = Math.max(400, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedStars(width, height);
    };

    const explode = (x: number, y: number, primaryColor: string, countOverride?: number) => {
      const count = countOverride ?? (intense ? 44 : 28);
      const secondaryColor =
        FIREWORK_COLORS[(FIREWORK_COLORS.indexOf(primaryColor) + 1) % FIREWORK_COLORS.length];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = (intense ? 1.5 : 1.15) + Math.random() * (intense ? 3.2 : 2.35);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          alpha: 0.95,
          decay: 0.009 + Math.random() * 0.011,
          size: 1.3 + Math.random() * 1.6,
          color: i % 3 === 0 ? secondaryColor : primaryColor,
          trail: [{ x, y }],
          twinkle: i % 4 === 0,
        });
      }

      // Soft inner champagne core shimmer
      for (let j = 0; j < 10; j++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.35 + Math.random() * 0.9;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.85,
          decay: 0.018 + Math.random() * 0.012,
          size: 1.2 + Math.random() * 1.1,
          color: "#FFF8E1",
          trail: [],
          twinkle: true,
        });
      }
    };

    const launchShell = (customX?: number, customTargetY?: number) => {
      if (shells.length > (intense ? 6 : 3)) return;
      const x = customX ?? width * (0.14 + Math.random() * 0.72);
      const targetY = customTargetY ?? height * (0.14 + Math.random() * 0.32);
      const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
      shells.push({
        x,
        y: height * (0.68 + Math.random() * 0.25),
        targetY,
        vy: -(5.4 + Math.random() * 2.4),
        color,
      });
    };

    const triggerSalvo = () => {
      if (prefersReduced) return;
      const spots = [
        [width * 0.24, height * 0.24, "#F7DC8C"],
        [width * 0.52, height * 0.18, "#FFF4D1"],
        [width * 0.78, height * 0.26, "#E8B858"],
        [width * 0.38, height * 0.34, "#E0526F"],
        [width * 0.66, height * 0.32, "#F4A67A"],
      ] as const;

      spots.forEach(([sx, sy, col], idx) => {
        window.setTimeout(() => {
          explode(sx, sy, col, 40);
        }, idx * 140);
      });
    };

    triggerSalvoRef.current = triggerSalvo;

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    if (prefersReduced) {
      drawStatic();
      return () => {
        triggerSalvoRef.current = null;
        ro.disconnect();
      };
    }

    // Gentle opening firework shortly after mount so page immediately feels alive
    const initTimer = window.setTimeout(() => {
      explode(width * 0.76, height * 0.22, "#F7DC8C", intense ? 42 : 28);
      if (intense) {
        explode(width * 0.26, height * 0.26, "#E0526F", 34);
      }
    }, 320);

    const frame = (ts: number) => {
      if (document.hidden) {
        lastTime = ts;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(0.05, lastTime ? (ts - lastTime) / 1000 : 0.016);
      lastTime = ts;
      const tSec = ts * 0.001;

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling constellations
      for (const s of stars) {
        const twinkle = 0.25 + 0.62 * (0.5 + 0.5 * Math.sin(tSec * s.speed + s.phase));
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.r > 1.5 && twinkle > 0.72) {
          ctx.strokeStyle = s.tint;
          ctx.lineWidth = 0.6;
          ctx.globalAlpha = twinkle * 0.45;
          ctx.beginPath();
          ctx.moveTo(s.x - 4, s.y);
          ctx.lineTo(s.x + 4, s.y);
          ctx.moveTo(s.x, s.y - 4);
          ctx.lineTo(s.x, s.y + 4);
          ctx.stroke();
        }
      }

      // 2. Periodic shell launches
      launchCooldown -= dt;
      if (launchCooldown <= 0) {
        launchShell();
        launchCooldown = intense
          ? 0.75 + Math.random() * 0.7
          : 2.3 + Math.random() * 1.9;
      }

      // 3. Rising shells
      for (let i = shells.length - 1; i >= 0; i--) {
        const sh = shells[i];
        sh.y += sh.vy * (dt * 60);
        sh.vy += 0.045 * (dt * 60);

        ctx.globalAlpha = 0.75;
        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = sh.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x, sh.y + 14);
        ctx.stroke();

        if (sh.y <= sh.targetY || sh.vy >= -0.8) {
          explode(sh.x, sh.y, sh.color);
          shells.splice(i, 1);
        }
      }

      // 4. Blossoming sparks with soft gravity & trails
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        const step = dt * 60;
        p.vx *= Math.pow(0.975, step);
        p.vy = p.vy * Math.pow(0.975, step) + 0.038 * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.alpha -= p.decay * step;

        if (p.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        if (p.trail.length > 0) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 5) p.trail.shift();

          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.75;
          ctx.lineCap = "round";
          ctx.globalAlpha = p.alpha * 0.34;
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let k = 1; k < p.trail.length; k++) {
            ctx.lineTo(p.trail[k].x, p.trail[k].y);
          }
          ctx.stroke();
        }

        const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(tSec * 22 + i) : 1;
        ctx.globalAlpha = Math.max(0, p.alpha * flicker * (intense ? 0.92 : 0.72));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.clearTimeout(initTimer);
      window.cancelAnimationFrame(rafId);
      triggerSalvoRef.current = null;
      ro.disconnect();
    };
  }, [intense]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none ${contained ? "absolute" : "fixed"} inset-0 z-0 overflow-hidden`}
      aria-hidden="true"
    >
      {/* Velvet midnight atmospheric glows */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 45% at 50% -4%, rgba(236, 196, 106, 0.20) 0%, rgba(18, 32, 58, 0.25) 45%, transparent 72%), radial-gradient(circle at 12% 88%, rgba(145, 22, 47, 0.24) 0%, transparent 48%), radial-gradient(circle at 88% 72%, rgba(214, 162, 72, 0.14) 0%, transparent 44%)",
        }}
      />

      {/* Subtle velvet sheen diagonal texture */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(247, 220, 140, 0.28) 0.75px, transparent 0.75px)",
          backgroundSize: "34px 34px",
        }}
      />

      {/* Real Canvas Fireworks & Constellation Starfield */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Warm Draped Fairy Lights Canopy (wire SVG + crisp circular glowing bulbs) */}
      <div
        className={`absolute inset-x-0 h-20 w-full sm:h-28 ${
          hasTopBanner ? "top-[82px] sm:top-[58px]" : "top-0"
        }`}
      >
        <svg
          viewBox="0 0 100 50"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <path
            d="M 0 2 Q 28 42 56 18 Q 78 40 100 6"
            fill="none"
            stroke="#C9A255"
            strokeOpacity="0.34"
            strokeWidth="0.32"
          />
          <path
            d="M 0 12 Q 32 52 60 26 Q 82 46 100 18"
            fill="none"
            stroke="#C9A255"
            strokeOpacity="0.22"
            strokeWidth="0.24"
          />
        </svg>

        {FAIRY_BULBS_TOP.map((b, i) => (
          <span
            key={`t-${i}`}
            className="animate-fairy-twinkle absolute block h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-2.5 sm:w-2.5"
            style={{
              left: `${b.left}%`,
              top: `${b.top}%`,
              background: "radial-gradient(circle, #FFFDF2 0%, #F7D47A 55%, rgba(232,169,56,0) 100%)",
              boxShadow: "0 0 10px 3px rgba(247, 212, 122, 0.72), 0 0 22px 6px rgba(232, 169, 56, 0.34)",
              animationDelay: `${(i * 0.43) % 3.2}s`,
            }}
          />
        ))}

        {FAIRY_BULBS_SECONDARY.map((b, i) => (
          <span
            key={`s-${i}`}
            className="animate-fairy-twinkle absolute block h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-2 sm:w-2"
            style={{
              left: `${b.left}%`,
              top: `${b.top}%`,
              background: "radial-gradient(circle, #FFFCE8 0%, #EFC563 55%, rgba(232,169,56,0) 100%)",
              boxShadow: "0 0 8px 2px rgba(243, 205, 112, 0.58), 0 0 16px 4px rgba(232, 169, 56, 0.25)",
              animationDelay: `${((i + 3) * 0.55) % 3.5}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
