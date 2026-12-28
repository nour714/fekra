"use client";

import { ExternalLink, Music } from "lucide-react";
import { parseExternalSong } from "@/lib/external-media";
import type { TemplateThemeTokens } from "@/lib/templates";

interface ExternalSongCardProps {
  url: string;
  theme: TemplateThemeTokens;
  variant?: "default" | "newyear";
  autoPlay?: boolean;
}

export function ExternalSongCard({
  url,
  theme,
  variant = "default",
  autoPlay = false,
}: ExternalSongCardProps) {
  const parsed = parseExternalSong(url, { autoPlay });
  if (!parsed) return null;
  const isNewYear = variant === "newyear";
  const heading = parsed.labelAr;
  const subtitle = parsed.embedUrl
    ? "اضغط تشغيل للاستماع مباشرة داخل الهدية"
    : "اضغط لفتح الأغنية والاستماع لها";

  return (
    <section
      aria-label={heading}
      className={`overflow-hidden rounded-3xl border p-4 sm:p-5 ${
        isNewYear ? "shadow-2xl backdrop-blur-md" : "shadow-md"
      }`}
      style={
        isNewYear
          ? {
              background:
                "linear-gradient(165deg, rgba(17, 32, 58, 0.88) 0%, rgba(9, 17, 34, 0.94) 100%)",
              borderColor: "rgba(240, 204, 118, 0.36)",
              color: theme.text,
            }
          : {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.text,
            }
      }
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
            aria-hidden="true"
          >
            <Music className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{heading}</p>
            <p className="truncate text-[11px]" style={{ color: theme.textMuted }}>
              {subtitle}
            </p>
          </div>
        </div>

        <a
          href={parsed.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-opacity hover:opacity-85"
          style={{ borderColor: theme.surfaceBorder, color: theme.accent }}
        >
          <span>فتح</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {parsed.provider === "youtube" && parsed.embedUrl ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-inner">
          <iframe
            src={parsed.embedUrl}
            title={parsed.labelAr}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        </div>
      ) : null}

      {parsed.provider === "spotify" && parsed.embedUrl ? (
        <div className="overflow-hidden rounded-2xl">
          <iframe
            src={parsed.embedUrl}
            title={parsed.labelAr}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="border-0"
          />
        </div>
      ) : null}

      {parsed.provider === "youtube" ? (
        <p className="mt-2.5 text-[11px] leading-relaxed" style={{ color: theme.textMuted }}>
          ملاحظة: بعض الأغاني على يوتيوب يمنع صاحبها التشغيل داخل مواقع أخرى — لو ظهر ذلك اضغط زر «فتح» بالأعلى.
        </p>
      ) : null}
    </section>
  );
}
