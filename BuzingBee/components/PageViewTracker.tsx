"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Clarity from "@microsoft/clarity";

// Sends one page view per route to the admin panel's Traffic & Leads.
// The API counts a visitor once per page per hour, so re-renders are harmless.
const API = process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.buzingbee.com/api";
const TRACK_URL = `${API}/analytics/track`;

// Microsoft Clarity (heatmaps, session recordings). Set only in .env.production, so local visits are not recorded.
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

const deviceType = () => {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "mobile";
  return "desktop";
};

export default function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (CLARITY_ID) Clarity.init(CLARITY_ID);
  }, []);

  useEffect(() => {
    // Local development would pollute the live numbers
    if (process.env.NODE_ENV !== "production" || !pathname) return;
    fetch(TRACK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ website: "buzingbee", page: pathname, device: deviceType() }),
      keepalive: true,
    }).catch(() => {});

    // the post's own view count: these pages are cached, so the server no longer counts each visit
    const [, section, slug] = pathname.match(/^\/(blog|case-studies)\/([^/]+)\/?$/) || [];
    if (slug) fetch(`${API}/${section}/slug/${slug}?trackView=true`, { mode: "no-cors", cache: "no-store" }).catch(() => {});
  }, [pathname]);

  return null;
}
