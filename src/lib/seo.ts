import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const baseUrl = getSiteUrl();
  const canonicalUrl = `${baseUrl}${input.path === "/" ? "" : input.path}`;
  const imageUrl = input.image
    ? input.image.startsWith("http")
      ? input.image
      : `${baseUrl}${input.image}`
    : `${baseUrl}/images/brand/usa-pharma-logo.png`;

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonicalUrl,
      siteName: "USA Pharma",
      title: input.title,
      description: input.description,
      images: [{ url: imageUrl, alt: input.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [imageUrl],
    },
  };
}

export function buildWebsiteJsonLd() {
  const baseUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "USA Pharma",
    url: baseUrl,
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  const baseUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path === "/" ? "" : item.path}`,
    })),
  };
}
