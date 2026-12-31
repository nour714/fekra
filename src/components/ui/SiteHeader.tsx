"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, LayoutGrid } from "lucide-react";
import { APP_CONFIG } from "@/lib/config";
import { BrandLogo } from "./BrandLogo";

interface SiteHeaderProps {
  isLoggedIn?: boolean;
  userEmail?: string | null;
}

function hasClientSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith("sb-") && part.includes("-auth-token"));
}

export function SiteHeader({ isLoggedIn }: SiteHeaderProps) {
  const [detectedLoggedIn, setDetectedLoggedIn] = useState(false);

  useEffect(() => {
    if (typeof isLoggedIn === "boolean") return;
    setDetectedLoggedIn(hasClientSessionCookie());
  }, [isLoggedIn]);

  const loggedIn = typeof isLoggedIn === "boolean" ? isLoggedIn : detectedLoggedIn;

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-3 pt-2.5 sm:px-6 sm:pt-3">
      <div className="pointer-events-auto mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full border border-[var(--border-subtle)] bg-white/90 px-3 shadow-lg shadow-[#18131a]/[0.06] backdrop-blur-md sm:h-16 sm:gap-3 sm:px-5">
        <Link
          href="/"
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
          aria-label={`الصفحة الرئيسية - ${APP_CONFIG.brandNameAr}`}
        >
          <BrandLogo size="sm" compactOnMobile />
        </Link>

        <nav aria-label="التنقل الرئيسي" className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          <Link
            href="/#templates"
            className="hidden min-h-[40px] items-center whitespace-nowrap rounded-full px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            القوالب
          </Link>
          <Link
            href={loggedIn ? "/dashboard" : "/auth"}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)] sm:min-h-[40px] sm:px-3.5 sm:text-sm"
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{loggedIn ? "هداياي" : "دخول"}</span>
          </Link>
          <Link
            href="/create"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)] sm:min-h-[40px] sm:px-4 sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span>اصنع هديتك</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
