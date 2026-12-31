import type { Metadata, Viewport } from "next";
import { Amiri, Aref_Ruqaa, IBM_Plex_Sans_Arabic } from "next/font/google";
import { VercelAnalytics } from "@/components/VercelAnalytics";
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
    default: `${APP_CONFIG.brandNameAr} — اصنع هدية رقمية تفاعلية في دقيقتين | هدايا أونلاين برابط وQR`,
    template: `%s | ${APP_CONFIG.brandNameAr}`,
  },
  description:
    "اصنع هدية رقمية تفاعلية مجاناً بالعربي: ظرف مختوم بالشمع، كلمة سر، كبسولة زمنية، رسالة صوتية بصوتك، عداد علاقة، كارت خدش، ومعرض صور — رابط فوري وQR Code لواتساب.",
  keywords: [
    "هدية رأس السنة 2027",
    "تهنئة رأس السنة برابط",
    "هدية رقمية تفاعلية",
    "هدايا أونلاين مصر",
    "رسالة حب برابط",
    "هدية عيد ميلاد رابط",
    "ظرف مختوم بالشمع",
    "كبسولة زمنية",
    "كارت خدش إلكتروني",
    "هدية تخرج رقمية",
    "هدية عيد الأم أونلاين",
    "منصة فكرة للهدايا",
    "Fekra digital gifts",
  ],
  authors: [{ name: APP_CONFIG.brandNameAr, url: APP_CONFIG.appUrl }],
  creator: APP_CONFIG.brandNameAr,
  publisher: APP_CONFIG.brandNameAr,
  alternates: {
    canonical: APP_CONFIG.appUrl,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "ar_EG",
    url: APP_CONFIG.appUrl,
    siteName: `${APP_CONFIG.brandNameAr} (${APP_CONFIG.brandNameEn})`,
    title: `${APP_CONFIG.brandNameAr} — اصنع هدية رقمية تفاعلية تُحفظ للذكرى`,
    description:
      "اختر قالباً، خصّصه بصورك وصوتك وكلمة سر بمعاينة حيّة، وشارك رابطاً خاصاً وQR Code على واتساب خلال دقيقتين — مجاناً.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_CONFIG.brandNameAr} — هدايا رقمية تفاعلية برابط وQR`,
    description:
      "ظرف مختوم بالشمع، عداد مباشر، رسالة صوتية، كبسولة زمنية، وكارت خدش — اصنع هديتك مجاناً في دقيقتين.",
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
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
        <VercelAnalytics />
      </body>
    </html>
  );
}
