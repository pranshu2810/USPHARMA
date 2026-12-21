import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/env";
import { getSiteContentSection } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function GET() {
  const baseUrl = getSiteUrl();
  const [hero, offices, products] = await Promise.all([
    getSiteContentSection("home.hero"),
    getSiteContentSection("contact.offices"),
    prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true },
      select: {
        name: true,
        slug: true,
        dosageForm: true,
        category: true,
        packSize: true,
        shortSummary: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const lines: string[] = [
    "# USA Pharma (Unique System Association)",
    "",
    `> ${hero.headline}. ${hero.subheadline} Product discovery and verified formulation directory with direct business & stockist enquiry support.`,
    "",
    "USA Pharma operates from Sahastradhara Road, Dehradun - 248001, Uttarakhand (Operations Hub) and Head Office Bangalore, Karnataka, India. Enquiries and orders are handled directly via the business contact desk rather than online e-commerce checkout.",
    "",
    "## Corporate & Enquiry Links",
    "",
    `- [Home](${baseUrl}/): Overview of USA Pharma and verified formulations`,
    `- [About USA Pharma](${baseUrl}/about): Corporate mission, vision, and Dehradun & Bangalore presence`,
    `- [Product Catalogue](${baseUrl}/products): Searchable directory of all ${products.length} verified formulations`,
    `- [Quality Assurance](${baseUrl}/quality-assurance): Composition transparency and quality governance standards`,
    `- [Contact & Business Enquiries](${baseUrl}/contact): Direct enquiry desk (${offices.email})`,
    `- [Privacy Policy](${baseUrl}/privacy-policy): Business enquiry data notice and DPDP rights`,
    "",
    "## Verified Formulations",
    "",
    ...products.map((p) => {
      const specs = [p.dosageForm, p.category, p.packSize].filter(Boolean).join(" | ");
      const summary = p.shortSummary ? ` — ${p.shortSummary}` : "";
      return `- [${p.name}](${baseUrl}/products/${p.slug}): ${specs}${summary}`;
    }),
    "",
    "## Office Details",
    "",
    `- Operations Address: ${offices.operationsAddress}`,
    `- Head Office: ${offices.headOffice}`,
    `- Business Hours: ${offices.businessHours}`,
    `- Email: ${offices.email}`,
    "",
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
