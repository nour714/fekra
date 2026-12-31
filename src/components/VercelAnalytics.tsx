"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

function redactSensitivePaths(event: BeforeSendEvent): BeforeSendEvent {
  try {
    const parsed = new URL(event.url);
    if (parsed.pathname.startsWith("/g/")) {
      parsed.pathname = "/g/[gift]";
      parsed.search = "";
      parsed.hash = "";
      return { ...event, url: parsed.toString() };
    }
    if (parsed.pathname.startsWith("/checkout/")) {
      parsed.pathname = "/checkout/[gift]";
      parsed.search = "";
      parsed.hash = "";
      return { ...event, url: parsed.toString() };
    }
  } catch {
    // Keep original event if URL parsing fails
  }
  return event;
}

export function VercelAnalytics() {
  return <Analytics beforeSend={redactSensitivePaths} />;
}
