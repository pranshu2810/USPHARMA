import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const FALLBACK_SITE_DATE = new Date("2026-12-20T00:00:00.000Z");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const [publishedProducts, latestSiteContent] = await Promise.all([
    prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true },
      select: { slug: true, updatedAt: true },
      orderBy: { name: "asc" },
    }),
    prisma.siteContent.findFirst({
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  const contentLastMod = latestSiteContent?.updatedAt ?? FALLBACK_SITE_DATE;
  const latestProductMod = publishedProducts.reduce<Date>(
    (latest, p) => (p.updatedAt > latest ? p.updatedAt : latest),
    contentLastMod
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: latestProductMod },
    { url: `${baseUrl}/about`, lastModified: contentLastMod },
    { url: `${baseUrl}/products`, lastModified: latestProductMod },
    { url: `${baseUrl}/quality-assurance`, lastModified: contentLastMod },
    { url: `${baseUrl}/contact`, lastModified: contentLastMod },
    { url: `${baseUrl}/privacy-policy`, lastModified: FALLBACK_SITE_DATE },
  ];

  const productRoutes: MetadataRoute.Sitemap = publishedProducts.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: p.updatedAt,
  }));

  return [...staticRoutes, ...productRoutes];
}
