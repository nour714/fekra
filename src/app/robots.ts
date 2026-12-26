import type { MetadataRoute } from "next";
import { APP_CONFIG } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/dashboard", "/auth", "/checkout/", "/g/"],
      },
    ],
    sitemap: `${APP_CONFIG.appUrl}/sitemap.xml`,
    host: APP_CONFIG.appUrl,
  };
}
