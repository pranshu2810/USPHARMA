import { prisma } from "@/lib/prisma";

export interface HomeHeroContent {
  brandName: string;
  tagline: string;
  headline: string;
  subheadline: string;
  ctaPrimaryText: string;
  ctaSecondaryText: string;
}

export interface AboutCompanyContent {
  heroTitle: string;
  heroSubtitle: string;
  whoWeAre: string;
  commitment: string;
  mission: string;
  vision: string;
  pillars: { title: string; description: string }[];
}

export interface QualityAssuranceContent {
  headline: string;
  summary: string;
  principles: { title: string; detail: string }[];
}

export interface ContactOfficesContent {
  email: string;
  operationsAddress: string;
  headOffice: string;
  businessHours: string;
  enquiryPrompt: string;
}

export const DEFAULT_SITE_CONTENT = {
  "home.hero": {
    brandName: "USA PHARMA",
    tagline: "Complementing Your Healing Touch",
    headline: "Innovative Medicinal Preparations for a Healthier Tomorrow",
    subheadline:
      "Where validated formulation science meets uncompromised quality. Dedicated to reliable, safe, and effective pharmaceutical and nutraceutical preparations.",
    ctaPrimaryText: "Explore Our Products",
    ctaSecondaryText: "Business Enquiry",
  } satisfies HomeHeroContent,
  "about.company": {
    heroTitle: "Building Healthier Communities with Quality and Innovation",
    heroSubtitle: "Committed to Excellence in Pharmaceutical and Medicinal Preparations",
    whoWeAre:
      "At USA Pharma, we are dedicated to improving lives through innovation, integrity, and a relentless commitment to quality in healthcare. Founded on the belief that everyone deserves access to safe and effective medication, we are proud to be a trusted name in the pharmaceutical industry.",
    commitment:
      "From our labs to your lives, we are committed to ethical practices, environmental responsibility, and a future where healthcare is a right—not a privilege.",
    mission:
      "To enhance global health by researching, developing, and delivering high-quality, affordable medicines that meet the needs of patients and healthcare providers worldwide.",
    vision:
      "A healthier world where breakthrough therapies are accessible to all — driven by science, compassion, and sustainable innovation.",
    pillars: [
      {
        title: "Quality First",
        description: "All our products adhere to strict regulatory standards, ensuring safety, reliability, and excellence.",
      },
      {
        title: "Innovation-Driven",
        description: "Driven by research and development to bring the latest medicinal advancements.",
      },
      {
        title: "Comprehensive Range",
        description: "Offering pharmaceutical and medicinal products tailored to diverse healthcare needs.",
      },
      {
        title: "People-Centered",
        description: "Patients and healthcare providers remain central to everything we formulate and supply.",
      },
    ],
  } satisfies AboutCompanyContent,
  "quality.assurance": {
    headline: "Uncompromised Pharmaceutical & Nutraceutical Quality Governance",
    summary:
      "Every formulation published by USA Pharma undergoes internal verification and administrative approval before becoming visible to healthcare professionals, partners, and the public.",
    principles: [
      {
        title: "Verified Composition Transparency",
        detail: "Only company-verified ingredient strengths, dosage forms, and pack specifications are displayed on product pages.",
      },
      {
        title: "Strict Approval & Audit Trail",
        detail: "Every product modification, image update, and publication decision requires administrative sign-off and is logged with full revision history.",
      },
      {
        title: "Safe Storage & Handling",
        detail: "Products are supplied through verified stockists and medical representatives with adherence to standard storage practices.",
      },
      {
        title: "Zero Unverified Claims",
        detail: "Healthcare accuracy takes priority over marketing copy—missing clinical or regulatory fields remain omitted until verified.",
      },
    ],
  } satisfies QualityAssuranceContent,
  "contact.offices": {
    email: "usapharma07@gmail.com",
    operationsAddress: "Sahastradhara Road, Dehradun - 248001, Uttarakhand",
    headOffice: "Bangalore (Head Office)",
    businessHours: "Monday – Saturday, 9:30 AM – 6:30 PM IST",
    enquiryPrompt: "If you have any questions regarding our products, distribution, or partnerships, please get in touch with us.",
  } satisfies ContactOfficesContent,
};

export async function getSiteContentSection<K extends keyof typeof DEFAULT_SITE_CONTENT>(
  key: K
): Promise<(typeof DEFAULT_SITE_CONTENT)[K]> {
  try {
    const record = await prisma.siteContent.findUnique({ where: { key } });
    if (!record) return DEFAULT_SITE_CONTENT[key];
    return { ...DEFAULT_SITE_CONTENT[key], ...JSON.parse(record.content) };
  } catch {
    return DEFAULT_SITE_CONTENT[key];
  }
}

export async function runWithBuildDbFallback<T>(
  query: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await query();
  } catch (err) {
    if (process.env.VERCEL && process.env.NODE_ENV === "production") {
      throw err;
    }
    return fallback;
  }
}
