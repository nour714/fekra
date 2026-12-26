import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { OCCASION_PAGES } from "@/lib/occasions-seo";
import { TEMPLATES } from "@/lib/templates";

describe("SEO routes (robots & sitemap)", () => {
  it("disallows private routes in robots.txt and points to sitemap", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(rules.allow).toBe("/");
    expect(rules.disallow).toContain("/g/");
    expect(rules.disallow).toContain("/admin");
    expect(rules.disallow).toContain("/api/");
    expect(rules.disallow).toContain("/dashboard");
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it("includes only public canonical URLs in sitemap and excludes private paths", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/create"))).toBe(true);

    for (const occ of OCCASION_PAGES) {
      expect(urls.some((u) => u.endsWith(`/occasions/${occ.slug}`))).toBe(true);
    }
    for (const tpl of TEMPLATES) {
      expect(urls.some((u) => u.endsWith(`/demo/${tpl.slug}`))).toBe(true);
    }

    for (const privatePrefix of ["/g/", "/admin", "/dashboard", "/auth", "/api/"]) {
      expect(urls.some((u) => u.includes(privatePrefix))).toBe(false);
    }
  });
});
