import { describe, it, expect } from "vitest";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  buildWebsiteJsonLd,
  clampDescription,
} from "@/lib/seo";
import robots from "@/app/robots";

describe("USA Pharma SEO, Schema & Crawlability Helpers", () => {
  it("normalizes canonical URLs consistently with root trailing slash", () => {
    const homeUrl = absoluteUrl("/");
    expect(homeUrl.endsWith("/")).toBe(true);
    expect(absoluteUrl("/products").endsWith("/products")).toBe(true);
    expect(absoluteUrl("about").endsWith("/about")).toBe(true);
  });

  it("clamps meta descriptions cleanly to SERP bounds without mid-word truncation", () => {
    const longDesc =
      "Browse verified tablets, capsules, and syrups by USA Pharma including V41 Multivitamin, DOLR-PRO Capsule, CACJO-GOLD Tablet, IDN PLUS LT Syrup, and LTOP-MAX preparations for healthcare partners.";
    const clamped = clampDescription(longDesc, 158);
    expect(clamped.length).toBeLessThanOrEqual(158);
    expect(clamped.endsWith(".")).toBe(true);
  });

  it("builds Product JSON-LD strictly for discovery & enquiry without inventing offers or ratings", () => {
    const jsonLd = buildProductJsonLd({
      name: "V41 MULTIVITAMIN TABLET",
      slug: "v41-multivitamin-tablet",
      category: "Medicine",
      dosageForm: "Tablet",
      productType: "Nutraceutical Product",
      packSize: "1x10x10",
      sku: "USA-V41-TAB",
      shortSummary: "Multivitamin tablet preparation.",
      description: null,
      primaryImageUrl: "/images/products/v41-multivitamin-tablet.png",
      images: [{ url: "/images/products/v41-multivitamin-tablet.png" }],
    });

    expect(jsonLd["@type"]).toBe("Product");
    expect(jsonLd.brand["@type"]).toBe("Brand");
    expect(jsonLd.manufacturer["@type"]).toBe("Organization");
    expect("offers" in jsonLd).toBe(false);
    expect("review" in jsonLd).toBe(false);
    expect("aggregateRating" in jsonLd).toBe(false);
    expect(jsonLd.additionalProperty?.map((p) => p.name)).toContain("Dosage Form");
  });

  it("builds connected Organization, WebSite, and BreadcrumbList JSON-LD", () => {
    const org = buildOrganizationJsonLd();
    const web = buildWebsiteJsonLd();
    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Products", path: "/products" },
    ]);

    expect(org["@type"]).toBe("Organization");
    expect(org.alternateName).toBe("Unique System Association");
    expect(web["@type"]).toBe("WebSite");
    expect(web.publisher["@id"]).toBe(org["@id"]);
    expect(crumbs.itemListElement[0]?.item).toBe(absoluteUrl("/"));
    expect(crumbs.itemListElement[1]?.item).toBe(absoluteUrl("/products"));
  });

  it("sets noindex on parameterized contact metadata and builds full Open Graph tags", () => {
    const homeMeta = buildPageMetadata({
      title: "USA Pharma | Verified Medicinal Preparations",
      description: "Verified pharmaceutical and nutraceutical preparations.",
      path: "/",
    });
    expect(homeMeta.title).toEqual({
      absolute: "USA Pharma | Verified Medicinal Preparations",
    });
    const homeImages = Array.isArray(homeMeta.openGraph?.images)
      ? homeMeta.openGraph.images
      : [];
    expect(homeImages[0]).toMatchObject({
      width: 1200,
      height: 630,
      type: "image/png",
    });
    expect((homeImages[0] as { secureUrl?: string })?.secureUrl).toMatch(/^https?:\/\//);

    const productMeta = buildPageMetadata({
      title: "V41 MULTIVITAMIN TABLET",
      description: "Verified tablet preparation.",
      path: "/products/v41-multivitamin-tablet",
      image: "/images/products/v41-multivitamin-tablet.png",
    });
    const prodImages = Array.isArray(productMeta.openGraph?.images)
      ? productMeta.openGraph.images
      : [];
    expect(prodImages.length).toBe(2);
    expect(prodImages[1]).toMatchObject({ width: 1200, height: 630 });

    const meta = buildPageMetadata({
      title: "Contact Us — Dehradun & Bangalore Offices",
      description: "Contact USA Pharma desk.",
      path: "/contact",
      noIndex: true,
    });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBe(absoluteUrl("/contact"));
  });

  it("configures robots.txt rules to block private routes and parameterized contact URLs", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    expect(rules.length).toBeGreaterThanOrEqual(3);
    const defaultRule = rules[0];
    expect(defaultRule?.disallow).toContain("/contact?*");
    expect(defaultRule?.disallow).toContain("/admin");
    expect(defaultRule?.disallow).toContain("/login");
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
