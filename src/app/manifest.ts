import type { MetadataRoute } from "next";
import { APP_CONFIG } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${APP_CONFIG.brandNameAr} — منصة الهدايا الرقمية التفاعلية`,
    short_name: APP_CONFIG.brandNameAr,
    description:
      "اصنع هدية رقمية تفاعلية بظرف مختوم بالشمع، كلمة سر، كبسولة زمنية، رسالة صوتية، وكارت خدش وشاركها على واتساب في دقيقتين.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F5",
    theme_color: "#8E1F3F",
    lang: "ar",
    dir: "rtl",
  };
}
