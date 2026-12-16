import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://usapharma.co.in").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/products", "/products/", "/quality-assurance", "/contact"],
        disallow: [
          "/admin",
          "/admin/",
          "/employee",
          "/employee/",
          "/login",
          "/forgot-password",
          "/reset-password",
          "/activate",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
