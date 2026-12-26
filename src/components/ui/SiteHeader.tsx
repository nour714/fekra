"use client";

import Link from "next/link";
import { Sparkles, LayoutGrid } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";

interface SiteHeaderProps {
  isLoggedIn?: boolean;
  userEmail?: string | null;
}

export function SiteHeader({ isLoggedIn = false }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[var(--text-primary)] transition-opacity hover:opacity-85"
          aria-label={`الصفحة الرئيسية - ${APP_CONFIG.brandNameAr}`}
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] font-script text-lg text-[#fdf6f0] shadow-sm ring-2 ring-[var(--accent-gold)]/60"
            aria-hidden="true"
          >
            ف
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-xl font-bold tracking-tight">
              {APP_CONFIG.brandNameAr}
            </span>
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              هدايا تفاعلية
            </span>
          </span>
        </Link>

        <nav aria-label="التنقل الرئيسي" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/#templates"
            className="hidden min-h-[40px] items-center rounded-full px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            القوالب
          </Link>
          <Link
            href={isLoggedIn ? "/dashboard" : "/auth"}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)]"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>{isLoggedIn ? "هداياي" : "دخول"}</span>
          </Link>
          <Link
            href="/create"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>اصنع هديتك</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
