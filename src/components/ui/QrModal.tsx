"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, ExternalLink, Share2, X } from "lucide-react";

interface QrModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
  recipientName?: string;
}

export function QrModal({ open, onClose, url, title, recipientName }: QrModalProps) {
  const [pngUrl, setPngUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !url) return;
    let cancelled = false;
    Promise.all([
      QRCode.toDataURL(url, { width: 640, margin: 2, color: { dark: "#18131A", light: "#FFFFFF" } }),
      QRCode.toString(url, { type: "svg", margin: 2, color: { dark: "#18131A", light: "#FFFFFF" } }),
    ])
      .then(([dataUrl, svg]) => {
        if (!cancelled) {
          setPngUrl(dataUrl);
          setSvgMarkup(svg);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [open, url]);

  if (!open) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard block
    }
  };

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `fekra-qr-${Date.now()}.png`;
    a.click();
  };

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = `fekra-qr-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(objectUrl);
  };

  const whatsappText = recipientName
    ? `عملتلك هدية خاصة 💌 يا ${recipientName} — افتح الرابط ده:\n${url}`
    : `عملتلك هدية خاصة 💌 — افتح الرابط ده:\n${url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="qr-modal-title" className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-auto mb-5 flex h-56 w-56 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-white p-3 shadow-inner">
          {pngUrl ? (
            <img src={pngUrl} alt="رمز QR لفتح الهدية" className="h-full w-full rounded-lg object-contain" />
          ) : (
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--accent-primary)] border-t-transparent" />
          )}
        </div>

        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-2">
          <input
            type="text"
            readOnly
            dir="ltr"
            value={url}
            aria-label="رابط الهدية"
            className="min-w-0 flex-1 bg-transparent px-2 text-xs font-mono text-[var(--text-primary)] outline-none"
          />
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--surface-ink)] px-3 text-xs font-semibold text-white hover:opacity-90"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "تم النسخ" : "نسخ"}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <Download className="h-4 w-4" />
            <span>تحميل PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadSvg}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
          >
            <Download className="h-4 w-4" />
            <span>تحميل SVG</span>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[#1F7A4D] px-3 text-sm font-semibold text-white hover:bg-[#19633F]"
          >
            <Share2 className="h-4 w-4" />
            <span>شارك واتساب</span>
          </a>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[var(--accent-primary)] px-3 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <ExternalLink className="h-4 w-4" />
            <span>افتح الهدية</span>
          </a>
        </div>
      </div>
    </div>
  );
}
