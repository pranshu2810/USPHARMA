import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

const SHARED_DISALLOW = [
  "/admin",
  "/admin/",
  "/employee",
  "/employee/",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/activate",
  "/health",
  "/api/",
  "/contact?*",
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: SHARED_DISALLOW,
      },
      // Search & real-time citation assistants
      {
        userAgent: ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "ChatGPT-User", "Claude-User"],
        allow: "/",
        disallow: SHARED_DISALLOW,
      },
      // AI model training user agents (explicitly grouped so policy can be toggled independently)
      {
        userAgent: ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "Applebot-Extended"],
        allow: "/",
        disallow: SHARED_DISALLOW,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
