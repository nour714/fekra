"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { TemplateThemeTokens } from "@/lib/templates";

interface ScratchCardProps {
  title: string;
  hint: string;
  revealAria: string;
  secretText: string;
  secretImageUrl?: string | null;
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
  onReveal?: () => void;
}

export function ScratchCard({
  title,
  hint,
  revealAria,
  secretText,
  secretImageUrl,
  theme,
  variant = "default",
  onReveal,
}: ScratchCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const isNewYear = variant === "newyear";

  const triggerReveal = () => {
    if (revealed) return;
    setRevealed(true);
    onReveal?.();
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(25);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || 320));
    const h = 190;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (isNewYear) {
      grad.addColorStop(0, "#C7973C");
      grad.addColorStop(0.28, "#F8E09B");
      grad.addColorStop(0.55, "#DFB252");
      grad.addColorStop(0.82, "#FCE8B2");
      grad.addColorStop(1, "#B8862E");
    } else {
      grad.addColorStop(0, theme.sealRim);
      grad.addColorStop(0.5, theme.accent);
      grad.addColorStop(1, theme.sealRim);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal shimmer lines
    ctx.strokeStyle = isNewYear ? "rgba(255,255,255,0.26)" : "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    if (isNewYear) {
      ctx.strokeStyle = "rgba(126, 20, 40, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 10, w - 20, h - 20);
    }

    ctx.fillStyle = theme.accentText;
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isNewYear ? "اكشط أمنية ٢٠٢٧ ✨" : "اكشط هنا ✨", w / 2, h / 2);
  }, [isNewYear, revealed, theme.accent, theme.accentText, theme.sealRim]);

  const checkProgress = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16; // sample every 4th pixel alpha
    let total = 0;
    for (let i = 3; i < data.length; i += step) {
      total += 1;
      if (data[i] < 128) cleared += 1;
    }
    if (total > 0 && cleared / total >= 0.42) {
      triggerReveal();
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  };

  return (
    <section
      aria-label={title}
      className={`rounded-3xl border p-5 text-center sm:p-7 ${isNewYear ? "shadow-2xl backdrop-blur-md" : "shadow-lg"}`}
      style={
        isNewYear
          ? {
              background:
                "linear-gradient(165deg, rgba(17, 32, 58, 0.88) 0%, rgba(9, 17, 34, 0.94) 100%)",
              borderColor: "rgba(240, 204, 118, 0.36)",
              color: theme.text,
              boxShadow:
                "0 22px 54px -16px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 244, 214, 0.14)",
            }
          : {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.text,
            }
      }
    >
      <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: theme.accent }}>
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <p className="mb-4 text-xs sm:text-sm" style={{ color: theme.textMuted }}>
        {hint}
      </p>

      <div
        className="relative mx-auto flex min-h-[190px] w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border p-5 shadow-inner"
        style={{
          backgroundColor: theme.paperBg,
          color: theme.paperText,
          borderColor: theme.sealRim + "66",
        }}
      >
        <motion.div
          animate={revealed ? { scale: [0.9, 1.04, 1], opacity: [0.6, 1] } : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3 text-center"
        >
          {secretImageUrl ? (
            <img
              src={secretImageUrl}
              alt="المفاجأة المخفية"
              className="mx-auto max-h-40 rounded-xl object-cover shadow"
            />
          ) : null}
          <p className="font-display text-xl font-bold leading-relaxed sm:text-2xl">
            {secretText}
          </p>
        </motion.div>

        {!revealed ? (
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
              checkProgress();
            }}
            onPointerCancel={() => {
              drawingRef.current = false;
              checkProgress();
            }}
            className="absolute inset-0 h-full w-full cursor-pointer touch-none rounded-2xl"
            aria-hidden="true"
          />
        ) : null}
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={triggerReveal}
          aria-label={revealAria}
          className="mt-3 text-xs font-medium underline underline-offset-4 opacity-85 hover:opacity-100"
          style={{ color: theme.accent }}
        >
          أو اضغط هنا لكشف المفاجأة فوراً
        </button>
      ) : null}
    </section>
  );
}
