"use client";

import { useEffect, useId, useRef } from "react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

export type ConfirmModalTone = "danger" | "warning" | "primary";

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  highlight?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmModalTone;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

const TONE_STYLES: Record<
  ConfirmModalTone,
  {
    iconWrap: string;
    confirmBtn: string;
    highlightBox: string;
    Icon: typeof Trash2;
  }
> = {
  danger: {
    iconWrap: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
    confirmBtn:
      "bg-rose-700 text-white hover:bg-rose-800 active:bg-rose-900 shadow-xs shadow-rose-900/15",
    highlightBox: "border-rose-200/70 bg-rose-50/50 text-rose-950",
    Icon: Trash2,
  },
  warning: {
    iconWrap: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80",
    confirmBtn:
      "bg-amber-700 text-white hover:bg-amber-800 active:bg-amber-900 shadow-xs shadow-amber-900/15",
    highlightBox: "border-amber-200/70 bg-amber-50/60 text-amber-950",
    Icon: AlertTriangle,
  },
  primary: {
    iconWrap: "bg-[#FDF2F5] text-[var(--accent-primary)] ring-1 ring-[#8E1F3F]/15",
    confirmBtn:
      "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] shadow-xs",
    highlightBox: "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--text-primary)]",
    Icon: AlertTriangle,
  },
};

export function ConfirmModal({
  open,
  title,
  description,
  highlight,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  tone = "danger",
  loading = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const titleId = useId();
  const descId = useId();
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus Cancel button on open so pressing Enter accidentally never triggers a destructive action
    const timer = window.setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, loading, onClose]);

  if (!open) return null;

  const styles = TONE_STYLES[tone];
  const Icon = styles.Icon;

  return (
    <div
      className="animate-modal-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-[#18131A]/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        className="animate-modal-card relative w-full max-w-[440px] rounded-t-[28px] border border-[var(--border-subtle)] bg-white px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag-handle hint */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-subtle)] sm:hidden"
        />

        {/* Close button */}
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="absolute end-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Icon + Title + Body */}
        <div className="flex flex-col items-center text-center sm:items-start sm:text-start">
          <div
            className={`mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl ${styles.iconWrap}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>

          <h2
            id={titleId}
            className="font-display pe-6 text-lg font-bold leading-snug text-[var(--text-primary)] sm:text-xl"
          >
            {title}
          </h2>

          {highlight ? (
            <div
              className={`mt-3 w-full rounded-2xl border px-3.5 py-2.5 text-center text-xs font-bold leading-relaxed sm:text-start sm:text-sm ${styles.highlightBox}`}
            >
              {highlight}
            </div>
          ) : null}

          <p
            id={descId}
            className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
          >
            {description}
          </p>
        </div>

        {/* Actions: mobile full-width stacked (Cancel at bottom), desktop inline */}
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={loading}
            onClick={onClose}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-white px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)] disabled:opacity-50 sm:min-h-[42px] sm:w-auto sm:rounded-xl sm:text-xs"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition-colors disabled:opacity-60 sm:min-h-[42px] sm:w-auto sm:rounded-xl sm:text-xs ${styles.confirmBtn}`}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Icon className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{loading ? "جاري التنفيذ…" : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
