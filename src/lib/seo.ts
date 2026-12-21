import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";

export function absoluteUrl(path: string): string {
  const baseUrl = getSiteUrl();
  if (!path || path === "/") return `${baseUrl}/`;
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
}

export function clampDescription(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).replace(/[,.;:\-\s]+$/, "")}.`;
}

function inferImageMimeType(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/png";
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const canonicalUrl = absoluteUrl(input.path);
  const baseUrl = getSiteUrl();
  const defaultOgUrl = `${baseUrl}/images/brand/usa-pharma-og.png`;
  const imageUrl = input.image
    ? input.image.startsWith("http")
      ? input.image
      : `${baseUrl}${input.image}`
    : defaultOgUrl;
  const description = clampDescription(input.description, 158);
  const ogImages = input.image
    ? [
        {
          url: imageUrl,
          secureUrl: imageUrl,
          type: inferImageMimeType(imageUrl),
          alt: input.title,
        },
        {
          url: defaultOgUrl,
          secureUrl: defaultOgUrl,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: "USA Pharma — Verified Medicinal Preparations",
        },
      ]
    : [
        {
          url: defaultOgUrl,
          secureUrl: defaultOgUrl,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: input.title,
        },
      ];

  return {
    title: input.path === "/" ? { absolute: input.title } : input.title,
    description,
    alternates: { canonical: canonicalUrl },
    ...(input.noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonicalUrl,
      siteName: "USA Pharma",
      title: input.title,
      description,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description,
      images: [{ url: imageUrl, alt: input.title }],
    },
  };
}

export function buildOrganizationJsonLd(offices?: {
  email?: string;
  operationsAddress?: string;
  headOffice?: string;
}) {
  const baseUrl = getSiteUrl();
  const email = offices?.email || "usapharma07@gmail.com";

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${baseUrl}/#organization`,
    name: "USA Pharma",
    alternateName: "Unique System Association",
    url: `${baseUrl}/`,
    logo: {
      "@type": "ImageObject",
      url: `${baseUrl}/images/brand/usa-pharma-logo.png`,
    },
    email,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        email,
        areaServed: "IN",
        availableLanguage: ["English", "Hindi"],
      },
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Sahastradhara Road",
      addressLocality: "Dehradun",
      postalCode: "248001",
      addressRegion: "Uttarakhand",
      addressCountry: "IN",
    },
    department: [
      {
        "@type": "Organization",
        name: "USA Pharma — Bangalore Head Office",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Bangalore",
          addressRegion: "Karnataka",
          addressCountry: "IN",
        },
      },
    ],
  };
}

export function buildWebsiteJsonLd() {
  const baseUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    name: "USA Pharma",
    alternateName: "Unique System Association",
    url: `${baseUrl}/`,
    publisher: { "@id": `${baseUrl}/#organization` },
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(product: {
  name: string;
  slug: string;
  category: string;
  dosageForm: string;
  productType: string | null;
  packSize: string | null;
  sku: string | null;
  shortSummary: string | null;
  description: string | null;
  primaryImageUrl: string | null;
  images?: { url: string }[];
}) {
  const baseUrl = getSiteUrl();
  const productUrl = absoluteUrl(`/products/${product.slug}`);
  const imageSet = Array.from(
    new Set(
      [product.primaryImageUrl, ...(product.images?.map((img) => img.url) ?? [])]
        .filter((u): u is string => Boolean(u))
        .map((u) => (u.startsWith("http") ? u : `${baseUrl}${u}`))
    )
  );

  const additionalProperty = [
    { "@type": "PropertyValue", name: "Dosage Form", value: product.dosageForm },
    ...(product.packSize
      ? [{ "@type": "PropertyValue", name: "Pack Size", value: product.packSize }]
      : []),
    ...(product.productType
      ? [{ "@type": "PropertyValue", name: "Classification", value: product.productType }]
      : []),
  ];

  const descriptionText =
    product.shortSummary ||
    product.description ||
    `${product.name} (${product.dosageForm}) verified ${product.category.toLowerCase()} preparation by USA Pharma.`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    url: productUrl,
    category: product.category,
    description: descriptionText,
    brand: {
      "@type": "Brand",
      name: "USA Pharma",
    },
    manufacturer: {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      name: "USA Pharma",
    },
    ...(product.sku ? { sku: product.sku } : {}),
    ...(imageSet.length === 1 ? { image: imageSet[0] } : imageSet.length > 1 ? { image: imageSet } : {}),
    ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
  };
}
