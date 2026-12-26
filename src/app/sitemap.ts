import type { MetadataRoute } from "next";
import { APP_CONFIG } from "@/lib/config";
import { OCCASION_PAGES } from "@/lib/occasions-seo";
import { TEMPLATES } from "@/lib/templates";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = APP_CONFIG.appUrl;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${base}/create`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${base}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const occasionRoutes: MetadataRoute.Sitemap = OCCASION_PAGES.map((occ) => ({
    url: `${base}/occasions/${occ.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const demoRoutes: MetadataRoute.Sitemap = TEMPLATES.map((tpl) => ({
    url: `${base}/demo/${tpl.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...occasionRoutes, ...demoRoutes];
}
