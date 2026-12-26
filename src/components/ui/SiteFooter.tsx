import Link from "next/link";
import { APP_CONFIG } from "@/lib/config";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <p className="font-display text-xl font-bold text-[var(--text-primary)]">
            {APP_CONFIG.brandNameAr}
          </p>
          <p className="max-w-md text-sm text-[var(--text-secondary)]">
            هدايا رقمية تفاعلية تُصنع في دقيقتين وتُحفظ للذكرى — متاحة مجاناً خلال الإطلاق التجريبي.
          </p>
        </div>

        <nav
          aria-label="روابط التذييل"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]"
        >
          <Link href="/#templates" className="hover:text-[var(--text-primary)]">
            القوالب
          </Link>
          <Link href="/create" className="hover:text-[var(--text-primary)]">
            استوديو التصميم
          </Link>
          <Link href="/privacy" className="hover:text-[var(--text-primary)]">
            سياسة الخصوصية
          </Link>
          <Link href="/terms" className="hover:text-[var(--text-primary)]">
            الشروط والأحكام
          </Link>
        </nav>
      </div>
    </footer>
  );
}
