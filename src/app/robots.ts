import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/about",
          "/products",
          "/products/",
          "/quality-assurance",
          "/contact",
          "/privacy-policy",
        ],
        disallow: [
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
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
