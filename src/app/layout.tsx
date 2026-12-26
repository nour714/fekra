import type { Metadata, Viewport } from "next";
import { Amiri, Aref_Ruqaa, IBM_Plex_Sans_Arabic } from "next/font/google";
import { APP_CONFIG } from "@/lib/config";
import "./globals.css";

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const arefRuqaa = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-aref-ruqaa",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_CONFIG.appUrl),
  title: {
    default: `${APP_CONFIG.brandNameAr} — اصنع هدية رقمية تفاعلية في دقيقتين`,
    template: `%s | ${APP_CONFIG.brandNameAr}`,
  },
  description:
    "منصة عربية لصناعة هدايا رقمية تفاعلية بظرف مختوم بالشمع، كلمة سر، كبسولة زمنية، رسالة صوتية، كارت خدش، ومعرض صور — شاركها فوراً برابط خاص أو QR Code.",
  openGraph: {
    type: "website",
    locale: "ar_EG",
    title: `${APP_CONFIG.brandNameAr} — هدايا رقمية تفاعلية تُحفظ للذكرى`,
    description:
      "اختر قالباً، خصّصه بمعاينة حيّة، وشارك لحظتك في رابط خاص وQR Code خلال دقيقتين — مجاناً خلال الإطلاق التجريبي.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#8E1F3F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmArabic.variable} ${amiri.variable} ${arefRuqaa.variable}`}
    >
      <body className="min-h-[100dvh] bg-[var(--surface-canvas)] text-[var(--text-primary)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-white"
        >
          انتقل إلى المحتوى الرئيسي
        </a>
        {children}
      </body>
    </html>
  );
}
