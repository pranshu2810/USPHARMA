import { PrismaClient } from "@prisma/client";
import { hash as argon2Hash } from "@node-rs/argon2";
import { DEFAULT_ROLE_PERMISSIONS } from "../src/lib/permissions";

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, {
    algorithm: 2, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

async function main() {
  console.log("Seeding USA Pharma relational database...");

  // 1. Seed Strictly 2 Authenticated Roles (3rd party is unauthenticated Public Viewer)
  const roleDefs = [
    {
      code: "ADMIN",
      name: "Administrator",
      description: "Manages the public website, pharmaceutical product approvals, employees, doctors/chemists, enquiries, and system security.",
      permissions: JSON.stringify(DEFAULT_ROLE_PERMISSIONS.ADMIN),
      isSystem: true,
    },
    {
      code: "EMPLOYEE",
      name: "Employee (Field Officer)",
      description: "Field officer / medical representative with access to assigned visits, attendance, and visit reporting.",
      permissions: JSON.stringify(DEFAULT_ROLE_PERMISSIONS.EMPLOYEE),
      isSystem: true,
    },
  ];

  const roles: Record<string, string> = {};
  for (const r of roleDefs) {
    const upserted = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, permissions: r.permissions },
      create: r,
    });
    roles[r.code] = upserted.id;
  }

  // Migrate any legacy roles to ADMIN and remove obsolete split roles
  const legacyRoles = await prisma.role.findMany({
    where: { code: { notIn: ["ADMIN", "EMPLOYEE"] } },
  });
  if (legacyRoles.length > 0) {
    const legacyRoleIds = legacyRoles.map((r) => r.id);
    await prisma.user.updateMany({
      where: { roleId: { in: legacyRoleIds } },
      data: { roleId: roles.ADMIN },
    });
    await prisma.role.deleteMany({
      where: { id: { in: legacyRoleIds } },
    });
  }

  // 2. Seed Territories
  const territoryDefs = [
    {
      code: "UK-DDN-CTRL",
      name: "Dehradun Central & Sahastradhara",
      city: "Dehradun",
      state: "Uttarakhand",
      region: "North India",
      description: "Primary operations hub covering Sahastradhara Road, Rajpur Road, and Clock Tower clinics.",
    },
    {
      code: "UK-DDN-WEST",
      name: "Dehradun West & Rishikesh",
      city: "Dehradun / Rishikesh",
      state: "Uttarakhand",
      region: "North India",
      description: "Covers Ballupur, Prem Nagar, Vikasnagar, and Rishikesh healthcare corridors.",
    },
    {
      code: "KA-BLR-SOUTH",
      name: "Bengaluru South",
      city: "Bengaluru",
      state: "Karnataka",
      region: "South India",
      description: "Head Office region covering Jayanagar, JP Nagar, and Koramangala medical networks.",
    },
  ];

  const territories: Record<string, string> = {};
  for (const t of territoryDefs) {
    const upserted = await prisma.territory.upsert({
      where: { code: t.code },
      update: t,
      create: t,
    });
    territories[t.code] = upserted.id;
  }

  // 3. Seed Users & Employee Profiles (Zero hardcoded credentials in code)
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@usapharma.co.in").trim().toLowerCase();
  const envAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const envEmployeePassword = process.env.SEED_EMPLOYEE_PASSWORD?.trim();
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  const adminPasswordHash = envAdminPassword ? await hashPassword(envAdminPassword) : null;
  const nowTs = new Date();

  const adminUser = existingAdmin
    ? await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          name: "USA Pharma Admin",
          roleId: roles.ADMIN,
          ...(adminPasswordHash
            ? {
                passwordHash: adminPasswordHash,
                status: "ACTIVE",
                isActive: true,
                emailVerifiedAt: existingAdmin.emailVerifiedAt ?? nowTs,
                activatedAt: existingAdmin.activatedAt ?? nowTs,
              }
            : {}),
        },
      })
    : await prisma.user.create({
        data: {
          email: adminEmail,
          employeeCode: "ADMIN-001",
          name: "USA Pharma Admin",
          phone: "+91-98000-00001",
          passwordHash: adminPasswordHash,
          roleId: roles.ADMIN,
          status: adminPasswordHash ? "ACTIVE" : "INVITED",
          isActive: Boolean(adminPasswordHash),
          emailVerifiedAt: adminPasswordHash ? nowTs : null,
          activatedAt: adminPasswordHash ? nowTs : null,
          invitedAt: adminPasswordHash ? null : nowTs,
        },
      });

  if (!existingAdmin && !adminPasswordHash) {
    console.warn(
      `[Seed] Created ${adminEmail} in INVITED state without a default password. Run "npm run db:bootstrap-admin" with BOOTSTRAP_ADMIN_EMAIL / BOOTSTRAP_ADMIN_PASSWORD to activate.`
    );
  }

  // Remove secondary split manager seed user if present so only Admin + Employees exist
  await prisma.user.deleteMany({
    where: { email: "products@usapharma.co.in" },
  });

  const employeeSeeds = [
    {
      email: "rahul.verma@usapharma.co.in",
      employeeCode: "EMP-DDN-01",
      name: "Rahul Verma",
      phone: "+91-98111-22334",
      territoryCode: "UK-DDN-CTRL",
      designation: "Senior Medical Representative",
      dailyVisitTarget: 8,
      monthlyVisitTarget: 160,
      managerName: "USA Pharma Operations",
    },
    {
      email: "priya.sharma@usapharma.co.in",
      employeeCode: "EMP-DDN-02",
      name: "Priya Sharma",
      phone: "+91-98111-33445",
      territoryCode: "UK-DDN-WEST",
      designation: "Medical Representative",
      dailyVisitTarget: 8,
      monthlyVisitTarget: 150,
      managerName: "USA Pharma Operations",
    },
    {
      email: "arjun.nair@usapharma.co.in",
      employeeCode: "EMP-BLR-01",
      name: "Arjun Nair",
      phone: "+91-98450-55667",
      territoryCode: "KA-BLR-SOUTH",
      designation: "Area Business Executive",
      dailyVisitTarget: 8,
      monthlyVisitTarget: 160,
      managerName: "Head Office Bangalore",
    },
  ];

  const empPasswordHash = envEmployeePassword ? await hashPassword(envEmployeePassword) : null;
  const empProfiles: Record<string, string> = {};
  for (const emp of employeeSeeds) {
    const existingEmpUser = await prisma.user.findUnique({ where: { email: emp.email } });
    const user = existingEmpUser
      ? await prisma.user.update({
          where: { id: existingEmpUser.id },
          data: {
            name: emp.name,
            phone: emp.phone,
            roleId: roles.EMPLOYEE,
            ...(empPasswordHash
              ? {
                  passwordHash: empPasswordHash,
                  status: "ACTIVE",
                  isActive: true,
                  emailVerifiedAt: existingEmpUser.emailVerifiedAt ?? nowTs,
                  activatedAt: existingEmpUser.activatedAt ?? nowTs,
                }
              : {}),
          },
        })
      : await prisma.user.create({
          data: {
            email: emp.email,
            employeeCode: emp.employeeCode,
            name: emp.name,
            phone: emp.phone,
            passwordHash: empPasswordHash,
            roleId: roles.EMPLOYEE,
            status: empPasswordHash ? "ACTIVE" : "INVITED",
            isActive: Boolean(empPasswordHash),
            emailVerifiedAt: empPasswordHash ? nowTs : null,
            activatedAt: empPasswordHash ? nowTs : null,
            invitedAt: empPasswordHash ? null : nowTs,
          },
        });
    const profile = await prisma.employeeProfile.upsert({
      where: { userId: user.id },
      update: {
        territoryId: territories[emp.territoryCode],
        designation: emp.designation,
        dailyVisitTarget: emp.dailyVisitTarget,
        monthlyVisitTarget: emp.monthlyVisitTarget,
        managerName: emp.managerName,
        isActive: true,
      },
      create: {
        userId: user.id,
        territoryId: territories[emp.territoryCode],
        designation: emp.designation,
        joiningDate: new Date("2025-01-15T00:00:00Z"),
        dailyVisitTarget: emp.dailyVisitTarget,
        monthlyVisitTarget: emp.monthlyVisitTarget,
        managerName: emp.managerName,
        isActive: true,
      },
    });
    empProfiles[emp.employeeCode] = profile.id;
  }

  // 4. Seed Verified Products (Original 6 from usapharma.co.in + 3 Amazon India listings)
  // Strictly preserving verified compositions, pack sizes, MRPs, and images without inventing unverified medical claims.
  interface VerifiedProductSeed {
    slug: string;
    sku: string;
    name: string;
    genericName?: string;
    productType: string;
    dosageForm: string;
    category: string;
    packSize: string;
    mrpLabel: string;
    mrpAmount: number;
    primaryImageUrl: string;
    shortSummary: string;
    description: string | null;
    indications?: string;
    dosageInstructions?: string;
    storageInstructions?: string;
    regulatoryInfo?: string;
    manufacturerInfo?: string;
    verificationNote: string;
    ingredients: { section: string; name: string; strength: string | null; unit: string | null }[];
  }

  const verifiedProducts: VerifiedProductSeed[] = [
    {
      slug: "v41-multivitamin-tablet",
      sku: "USA-V41-TAB",
      name: "V41 MULTIVITAMIN TABLET",
      productType: "Nutraceutical Product",
      dosageForm: "Tablet",
      category: "Medicine",
      packSize: "1x10x10",
      mrpLabel: "₹200 / Strip",
      mrpAmount: 200,
      primaryImageUrl: "/images/products/v41-multivitamin-tablet.png",
      shortSummary: "Nutraceutical multivitamin, multimineral, antioxidant, fatty acid, and amino acid tablet formulation.",
      description: null, // Intentionally null: old site carried a mismatched template description; await verified company copy.
      verificationNote:
        "Verified composition and MRP imported from usapharma.co.in. Leftover template description was removed to preserve pharmaceutical accuracy.",
      ingredients: [
        { section: "Energy Value (Approx.)", name: "Energy", strength: "3.55", unit: "Kcal" },
        { section: "Energy Value (Approx.)", name: "Carbohydrate", strength: "0.34", unit: "Gm" },
        { section: "Energy Value (Approx.)", name: "Protein", strength: "0.11", unit: "Gm" },
        { section: "Energy Value (Approx.)", name: "Fat", strength: "0.01", unit: "Gm" },
        { section: "Antioxidants & Natural Extracts", name: "Alpha Lipoic Acid", strength: "25", unit: "mg" },
        { section: "Antioxidants & Natural Extracts", name: "Ginkgo Biloba Extract", strength: "15", unit: "mg" },
        { section: "Antioxidants & Natural Extracts", name: "Citrus Bioflavonoids", strength: "12.5", unit: "mg" },
        { section: "Antioxidants & Natural Extracts", name: "Natural Mixed Carotenoids", strength: "11.30", unit: "mg" },
        { section: "Antioxidants & Natural Extracts", name: "Lycopene", strength: "10", unit: "mg" },
        { section: "Antioxidants & Natural Extracts", name: "Green Tea Extract", strength: "5000", unit: "MCG" },
        { section: "Antioxidants & Natural Extracts", name: "Grape Seed Extract", strength: "20", unit: "mg" },
        { section: "Multivitamins", name: "Vitamin C", strength: "30", unit: "mg" },
        { section: "Multivitamins", name: "Vitamin B3", strength: "10", unit: "mg" },
        { section: "Multivitamins", name: "Tocopherol", strength: "10", unit: "mg" },
        { section: "Multivitamins", name: "Benfotiamine", strength: "5", unit: "mg" },
        { section: "Multivitamins", name: "Inositol", strength: "5", unit: "mg" },
        { section: "Multivitamins", name: "Vitamin B6", strength: "2", unit: "mg" },
        { section: "Multivitamins", name: "Vitamin B2", strength: "1.4", unit: "mg" },
        { section: "Multivitamins", name: "Cyanocobalamin", strength: "250", unit: "MCG" },
        { section: "Multivitamins", name: "Folic Acid", strength: "409", unit: "MCG" },
        { section: "Multivitamins", name: "Lutein", strength: "100", unit: "MCG" },
        { section: "Multivitamins", name: "Biotin", strength: "30", unit: "MCG" },
        { section: "Multivitamins", name: "Vitamin A", strength: "15", unit: "MCG" },
        { section: "Multivitamins", name: "Vitamin D3", strength: "1600", unit: "I.U." },
        { section: "Fatty Acids", name: "EPA", strength: "90", unit: "mg" },
        { section: "Fatty Acids", name: "DHA (Veg)", strength: "60", unit: "mg" },
        { section: "Multiminerals", name: "Iron", strength: "25", unit: "mg" },
        { section: "Multiminerals", name: "Zinc", strength: "12.5", unit: "mg" },
        { section: "Multiminerals", name: "Potassium", strength: "15", unit: "mg" },
        { section: "Multiminerals", name: "Chloride", strength: "10", unit: "mg" },
        { section: "Multiminerals", name: "Magnesium", strength: "10", unit: "mg" },
        { section: "Multiminerals", name: "Manganese", strength: "2", unit: "mg" },
        { section: "Multiminerals", name: "Copper", strength: "2", unit: "mg" },
        { section: "Multiminerals", name: "Chromium", strength: "200", unit: "MCG" },
        { section: "Multiminerals", name: "Iodine", strength: "25", unit: "MCG" },
        { section: "Multiminerals", name: "Sodium Selenium", strength: "20", unit: "MCG" },
        { section: "Essential Amino Acids", name: "L-Lysine", strength: "20", unit: "mg" },
        { section: "Essential Amino Acids", name: "Q Ni", strength: "10", unit: "mg" },
        { section: "Essential Amino Acids", name: "DL-Methionine", strength: "10", unit: "mg" },
        { section: "Essential Amino Acids", name: "L-Glutamic Acid", strength: "10", unit: "mg" },
        { section: "Essential Amino Acids", name: "L-Arginine", strength: "10", unit: "mg" },
        { section: "Essential Amino Acids", name: "L-Choline Bitartrate", strength: "2.5", unit: "mg" },
        { section: "Essential Amino Acids", name: "L-Carnitine L-Tartrate", strength: "2.5", unit: "mg" },
        { section: "Essential Amino Acids", name: "L-Cysteine", strength: "25", unit: "MCG" },
        {
          section: "Other Ingredients",
          name: "Starch, DCP, Talcum Powder, PVPK-30, Lactose, MCCP, Silicon Dioxide, Class II Preservatives, Coating Colour (Iron Red Oxide)",
          strength: null,
          unit: null,
        },
      ],
    },
    {
      slug: "dolr-pro-capsule",
      sku: "USA-DOLR-CAP",
      name: "DOLR-PRO CAPSULE",
      productType: "Nutraceutical Product",
      dosageForm: "Capsule",
      category: "Medicine",
      packSize: "1x10x10",
      mrpLabel: "₹200 / Strip",
      mrpAmount: 200,
      primaryImageUrl: "/images/products/dolr-pro-capsule.png",
      shortSummary: "Proprietary probiotic blend capsule with Fructooligosaccharides and Lactitol.",
      description:
        "Proprietary Probiotic Blend (5 billion CFU*): Bacillus coagulans Unique S-2, Lactobacillus rhamnosus UBRL-58, Bifidobacterium longum UBBL-64, Bifidobacterium bifidum UBBB-55, Saccharomyces boulardii Unique-28, Streptococcus thermophilus UBST-50.",
      verificationNote: "Verified composition and MRP imported from usapharma.co.in.",
      ingredients: [
        {
          section: "Proprietary Probiotic Blend",
          name: "Bacillus coagulans Unique S-2, Lactobacillus rhamnosus UBRL-58, Bifidobacterium longum UBBL-64, Bifidobacterium bifidum UBBB-55, Saccharomyces boulardii Unique-28, Streptococcus thermophilus UBST-50",
          strength: "5 billion",
          unit: "CFU*",
        },
        { section: "Key Ingredients", name: "Fructooligosaccharides", strength: "100", unit: "MG" },
        { section: "Key Ingredients", name: "Lactitol", strength: "50", unit: "MG" },
        { section: "Nutrients Per Serving (Approx. Theoretical Value)", name: "Energy", strength: "1.706", unit: "kcal" },
        { section: "Nutrients Per Serving (Approx. Theoretical Value)", name: "Protein", strength: "0.037", unit: "G" },
        { section: "Nutrients Per Serving (Approx. Theoretical Value)", name: "Carbohydrates", strength: "0.384", unit: "G" },
        { section: "Nutrients Per Serving (Approx. Theoretical Value)", name: "Fat", strength: "0.002", unit: "G" },
      ],
    },
    {
      slug: "cacjo-gold-tablet",
      sku: "USA-CACJO-TAB",
      name: "CACJO-GOLD TABLET",
      productType: "Nutraceutical Product",
      dosageForm: "Tablet",
      category: "Health Supplement Tablet",
      packSize: "1x10x10",
      mrpLabel: "₹240 / Strip",
      mrpAmount: 240,
      primaryImageUrl: "/images/products/cacjo-gold-tablet.png",
      shortSummary: "Health supplement tablet formulated with Cissus Quadrangularis, Calcium Carbonate, Collagen Peptide-II, Glucosamine, Chondroitin, Vitamin D3, and Vitamin K2-7.",
      description: null,
      verificationNote: "Verified composition and MRP imported from usapharma.co.in.",
      ingredients: [
        { section: "Key Ingredients", name: "Cissus Quadrangularis", strength: "500", unit: "MG" },
        { section: "Key Ingredients", name: "Calcium Carbonate", strength: "500", unit: "MG" },
        { section: "Key Ingredients", name: "Chondroitin Sulphate", strength: "200", unit: "MG" },
        { section: "Key Ingredients", name: "Glucosamine", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Curcumin Extract (Curcuminoids)", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Magnesium (Magnesium Sulphate)", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Collagen Peptide-II", strength: "40", unit: "MG" },
        { section: "Key Ingredients", name: "Sodium Hyaluronate", strength: "40", unit: "MG" },
        { section: "Key Ingredients", name: "Zinc (Zinc Sulphate)", strength: "10", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin E", strength: "10", unit: "MG" },
        { section: "Key Ingredients", name: "L-Arginine", strength: "5", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin D3", strength: "600", unit: "IU" },
        { section: "Key Ingredients", name: "Folic Acid", strength: "176.47", unit: "MCG" },
        { section: "Key Ingredients", name: "Vitamin K2-7", strength: "45", unit: "MCG" },
        { section: "Key Ingredients", name: "Cyanocobalamin", strength: "2.2", unit: "MCG" },
      ],
    },
    {
      slug: "idn-plus-lt-syrup",
      sku: "USA-IDNLT-SYP",
      name: "IDN PLUS LT SYRUP",
      productType: "Nutraceutical Product",
      dosageForm: "Syrup",
      category: "Medicine",
      packSize: "1 Unit",
      mrpLabel: "₹220 / Unit",
      mrpAmount: 220,
      primaryImageUrl: "/images/products/idn-plus-lt-syrup.png",
      shortSummary: "Nutraceutical syrup containing L-Ornithine-L-Aspartate, Tricholine Citrate, Silymarin, Metadoxine, and B-complex vitamins.",
      description: null,
      verificationNote: "Verified composition and MRP imported from usapharma.co.in.",
      ingredients: [
        { section: "Nutritional Information", name: "Energy Value", strength: "9", unit: "Kcal" },
        { section: "Nutritional Information", name: "Carbohydrates", strength: "2.25", unit: "G" },
        { section: "Nutritional Information", name: "Dietary Fibre", strength: "0.00", unit: "G" },
        { section: "Nutritional Information", name: "Fat", strength: "0.00", unit: "G" },
        { section: "Key Ingredients", name: "L-Ornithine-L-Aspartate", strength: "159", unit: "MG" },
        { section: "Key Ingredients", name: "Tricholine Citrate", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Silymarin", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Metadoxine", strength: "50", unit: "MG" },
        { section: "Key Ingredients", name: "Niacinamide", strength: "17", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin B1", strength: "5", unit: "MG" },
        { section: "Key Ingredients", name: "Calcium-D-Pantothenate", strength: "5", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin B2", strength: "2", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin B6", strength: "1.5", unit: "MG" },
        { section: "Key Ingredients", name: "Vitamin B12", strength: "2.2", unit: "MCG" },
      ],
    },
    {
      slug: "idn-plus-tablet",
      sku: "USA-IDN-TAB",
      name: "IDN PLUS TABLET",
      productType: "Nutraceutical Product",
      dosageForm: "Tablet",
      category: "Medicine",
      packSize: "1x10x10",
      mrpLabel: "₹200 / Strip",
      mrpAmount: 200,
      primaryImageUrl: "/images/products/idn-plus-tablet.png",
      shortSummary: "Film-coated tablet containing digestive enzymes, Activated Charcoal, and Simethicone.",
      description: null,
      verificationNote: "Verified composition and MRP imported from usapharma.co.in.",
      ingredients: [
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Activated Charcoal", strength: "100", unit: "Mg" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Fungal Diastase", strength: "100", unit: "Mg" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Alpha Amylase", strength: "70", unit: "Mg" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Alpha Galactosidase", strength: "170000", unit: "FAU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Lactase", strength: "450", unit: "calu" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Glucoamylase", strength: "1000", unit: "ALU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Dried Yeast", strength: "45", unit: "AGU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Invertase", strength: "25", unit: "Mg" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Peptidase", strength: "200", unit: "SU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Cellulase", strength: "1000", unit: "CU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Beta Glucanase", strength: "30", unit: "BGU" },
        { section: "Nutritional Information (Approx. value per film-coated tablet)", name: "Simethicone", strength: "50", unit: "Mg" },
      ],
    },
    {
      slug: "v41-bostr-syrup",
      sku: "USA-V41B-SYP",
      name: "V41-BOSTR SYRUP",
      productType: "Nutraceutical Product",
      dosageForm: "Syrup",
      category: "Medicine",
      packSize: "1 Unit",
      mrpLabel: "₹220 / Unit",
      mrpAmount: 220,
      primaryImageUrl: "/images/products/v41-bostr-syrup.png",
      shortSummary: "Multivitamin, Ferric Ammonium Citrate, Zinc, Lysine, and Flax Seed Oil syrup formulation (per 10 ml).",
      description: null,
      verificationNote: "Verified composition and MRP imported from usapharma.co.in.",
      ingredients: [
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Ferric Ammonium Citrate (Eq. to Elemental Iron 32.8 MG)", strength: "160", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin C", strength: "59", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Lysine Hydrochloride", strength: "29", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Zinc Sulphate", strength: "12", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Niacinamide", strength: "10", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "M Inositol", strength: "7.5", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Choline Chloride", strength: "3.46", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "D-Panthenol", strength: "3", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Flax Seed Oil", strength: "3", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Thiamine Hydrochloride", strength: "2.5", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin B8", strength: "2", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Riboflavine", strength: "1", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin B9", strength: "1", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Pyridoxine Hydrochloride", strength: "0.5", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Folic Acid", strength: "0.5", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin B7", strength: "0.5", unit: "MG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin A (As Palmitate)", strength: "1050", unit: "IU" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Cholecalciferol", strength: "800", unit: "IU" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Vitamin E", strength: "10", unit: "IU" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Biotin", strength: "29", unit: "MCG" },
        { section: "Key Ingredients (Each 10 ml Contains)", name: "Cyanocobalamin", strength: "2.2", unit: "MCG" },
      ],
    },
    {
      slug: "v41-bostr-sugar-free-syrup",
      sku: "V41BOSTR200ML",
      name: "V41-BOSTR SUGAR FREE SYRUP",
      genericName: "Multivitamin, Iron & Multimineral Syrup (Mixed Fruit Flavour, 200 ml)",
      productType: "Health Supplement",
      dosageForm: "Syrup",
      category: "Multivitamin & Iron Syrup",
      packSize: "200 ml Bottle",
      mrpLabel: "₹220 / 200 ml",
      mrpAmount: 220,
      primaryImageUrl: "/images/products/v41-bostr-sugar-free-syrup.png",
      shortSummary:
        "Sugar-free mixed fruit flavour health restorative syrup with Protein Hydrolysate, Ferric Ammonium Citrate, Zinc, Manganese, and Vitamin B-Complex (200 ml).",
      description:
        "A natural health restorative sugar-free mixed fruit flavour formulation enriched with Protein Hydrolysate, Ferric Ammonium Citrate (Iron), Zinc Sulphate, Manganese Sulphate, Vitamin B-Complex (B2, B3, B5, B6, B12), and Folic Acid in a sorbitol base. Listed on Amazon India (ASIN: B0GXQ1KKP1).",
      dosageInstructions:
        "As directed by the Dietician. Do not exceed the daily recommended usage. Keep out of reach of children.",
      storageInstructions:
        "Store in a cool, dry & dark place below 23°C. Protect from direct sunlight & moisture.",
      regulatoryInfo:
        "Health Supplement. Not For Medicinal Use. Not intended to diagnose, treat, cure or prevent any disease or disorder. FSSAI Lic No.: 12122999000234",
      manufacturerInfo:
        "Manufactured in India by: OM SAI HEALTHCARE (An ISO 9001:2015 & WHO-GMP Certified Company), Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab 140201 | Marketed by: U.S.A. PHARMA, Sahastradhara Road, Dehradun - 248001, Uttarakhand",
      verificationNote:
        "Verified from official V41-Bostr Sugar Free 200ml carton artwork and Amazon India listing https://www.amazon.in/dp/B0GXQ1KKP1.",
      ingredients: [
        { section: "Nutritional Information (Per 10 ml)", name: "Energy Value", strength: "3.22", unit: "kcal" },
        { section: "Nutritional Information (Per 10 ml)", name: "Carbohydrates", strength: "0.325", unit: "g" },
        { section: "Nutritional Information (Per 10 ml)", name: "Dietary Fibre", strength: "0.11", unit: "g" },
        { section: "Nutritional Information (Per 10 ml)", name: "Fat", strength: "0.1", unit: "g" },
        { section: "Composition (Per 10 ml)", name: "Protein Hydrolysate", strength: "1500", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Ferric Ammonium Citrate", strength: "89.2", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Zinc (Zinc Sulphate)", strength: "10", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Vitamin B3 (Nicotinamide)", strength: "10", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Manganese (Manganese Sulphate)", strength: "4", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Vitamin B5 (D-Panthenol)", strength: "2.5", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Vitamin B2 (Riboflavin)", strength: "0.5", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Vitamin B6 (Pyridoxine HCl)", strength: "0.5", unit: "mg" },
        { section: "Composition (Per 10 ml)", name: "Folic Acid", strength: "150", unit: "mcg" },
        { section: "Composition (Per 10 ml)", name: "Vitamin B12 (Cyanocobalamin)", strength: "0.5", unit: "mcg" },
        {
          section: "Other Ingredients",
          name: "Sorbitol Base, Xanthangum (INS 415), Humectant (INS 420(i)), Sequestrant (INS 386), Acidity Regulator (INS 330), Sweetener (954 (iv)), Class II Preservatives (INS 211), Polysorbates",
          strength: null,
          unit: null,
        },
      ],
    },
    {
      slug: "idn-plus-digestive-enzyme-100-tablets",
      sku: "IDN-PLUS-100TAB",
      name: "IDN PLUS MULTI DIGESTIVE ENZYME TABLETS",
      genericName: "Digestive Enzyme Tablets (10 x 10 Box Pack)",
      productType: "Nutraceutical Product",
      dosageForm: "Tablet",
      category: "Digestive Enzymes",
      packSize: "10 x 10 Tablets (100 Count)",
      mrpLabel: "₹2,100 / Box (100 Tabs)",
      mrpAmount: 2100,
      primaryImageUrl: "/images/products/idn-plus-digestive-enzyme-100-tablets.png",
      shortSummary:
        "10 x 10 box presentation of Multi Digestive Enzyme Tablets with Papain, Fungal Diastase, Alpha Amylase, Lactase, Glucoamylase, Cellulase, Activated Charcoal, and Simethicone.",
      description:
        "Complete digestive support tablets formulated with Digestive Enzyme Blend, Papain, Fungal Diastase, Alpha Amylase, Lactase, Glucoamylase, Cellulase, Dried Yeast, Activated Charcoal, and Simethicone in a 10 x 10 (100 count) box pack. Listed on Amazon India (ASIN: B0GV7FGJN3).",
      dosageInstructions: "Recommended 1–2 tablets daily or as advised by a healthcare professional.",
      manufacturerInfo:
        "Manufactured & Packed by: OM SAI HEALTHCARE, Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab – 140201, India | Marketed by: U.S.A. PHARMA",
      verificationNote:
        "Verified from Amazon India listing https://www.amazon.in/dp/B0GV7FGJN3 (Item Part Number: IDN-PLUS-100TAB, Net Quantity: 100.0 Count).",
      ingredients: [
        { section: "Key Ingredients (Listing Specification)", name: "Digestive Enzyme Blend", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Papain", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Fungal Diastase", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Alpha Amylase", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Lactase", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Glucoamylase", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Cellulase", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Dried Yeast", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Activated Charcoal", strength: null, unit: null },
        { section: "Key Ingredients (Listing Specification)", name: "Simethicone", strength: null, unit: null },
      ],
    },
    {
      slug: "idn-plus-lt-liver-tonic-200ml",
      sku: "IDN-PLUS-LT-200ML",
      name: "IDN PLUS LT LIVER TONIC (200ML)",
      genericName: "Hepato-Protective Liver Tonic (Sugar Free, Mixed Fruit Flavour)",
      productType: "Nutraceutical Product",
      dosageForm: "Syrup",
      category: "Liver Support Supplement",
      packSize: "200 ml Bottle",
      mrpLabel: "₹220 / 200 ml",
      mrpAmount: 220,
      primaryImageUrl: "/images/products/idn-plus-lt-liver-tonic-200ml.png",
      shortSummary:
        "Sugar-free mixed fruit flavour advanced hepato-protective liver tonic with Silymarin, L-Ornithine-L-Aspartate, Calcium-D-Pantothenate, Metadoxine, Choline, and Vitamin B-Complex (200 ml).",
      description:
        "Advanced hepato-protective sugar-free liver support syrup in Mixed Fruit Flavour (200 ml bottle), formulated with Silymarin, L-Ornithine-L-Aspartate, Calcium-D-Pantothenate, Metadoxine, Choline, and Vitamin B-Complex. Listed on Amazon India (ASIN: B0GX62H178).",
      manufacturerInfo:
        "Manufactured & Packed by: OM SAI HEALTHCARE, Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab – 140201, India",
      verificationNote:
        "Verified from packaging artwork and Amazon India listing https://www.amazon.in/dp/B0GX62H178 (Item Part Number: IDN-PLUS-LT-200ML, Net Quantity: 200.0 ml).",
      ingredients: [
        { section: "Key Ingredients (Listing & Pack Specification)", name: "Silymarin", strength: null, unit: null },
        { section: "Key Ingredients (Listing & Pack Specification)", name: "L-Ornithine-L-Aspartate", strength: null, unit: null },
        { section: "Key Ingredients (Listing & Pack Specification)", name: "Calcium-D-Pantothenate", strength: null, unit: null },
        { section: "Key Ingredients (Listing & Pack Specification)", name: "Metadoxine", strength: null, unit: null },
        { section: "Key Ingredients (Listing & Pack Specification)", name: "Choline", strength: null, unit: null },
        { section: "Key Ingredients (Listing & Pack Specification)", name: "Vitamin B-Complex", strength: null, unit: null },
      ],
    },
    {
      slug: "ltop-max-tablet",
      sku: "Ltop-max-100",
      name: "LTOP-MAX TABLET",
      genericName: "Ayurvedic Vitality Booster Tablets (Long Time Original Power)",
      productType: "Ayurvedic Proprietary Medicine",
      dosageForm: "Tablet",
      category: "Ayurvedic Vitality & Wellness",
      packSize: "10 x 10 Tablets (100 Blister Pack)",
      mrpLabel: "₹2,400 / Box (100 Tabs)",
      mrpAmount: 2400,
      primaryImageUrl: "/images/products/ltop-max-tablet.png",
      shortSummary:
        "Ayurvedic vitality booster tablets formulated with 18 natural herbal ingredients including Ashwagandha, Shilajit, Shatavari, Safed Musli, Vidarikand, and Kaunch Beej (10 x 10 blister pack).",
      description:
        "LTOP-MAX (Long Time Original Power) Vitality Booster Tablets combine 18 Ayurvedic botanicals including Ashwagandha, Shilajit, Shatavari, Safed Musli, Vidarikand, and Kaunch Beej to support everyday stamina, energy, and stress balance. Non-GMO, gluten-free, with no artificial additives or fillers. Listed on Amazon India (ASIN: B0HTJL44G5).",
      indications:
        "Supports stamina, everyday energy levels, and balanced stress management for adults.",
      manufacturerInfo:
        "Manufactured & Packed by: OM SAI HEALTHCARE, Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab – 140201, India | Marketed by: U.S.A. PHARMA (Unique System Association)",
      verificationNote:
        "Verified from official LTOP-MAX 10x10 box artwork and Amazon India listing https://www.amazon.in/dp/B0HTJL44G5 (Item Part Number: Ltop-max-100, Net Quantity: 100 Tablets). Per-tablet mg breakdown omitted until carton back panel is provided.",
      ingredients: [
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Ashwagandha", strength: null, unit: null },
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Shilajit", strength: null, unit: null },
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Shatavari", strength: null, unit: null },
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Safed Musli", strength: null, unit: null },
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Vidarikand", strength: null, unit: null },
        { section: "Key Ayurvedic Ingredients (18-Herb Formula)", name: "Kaunch Beej", strength: null, unit: null },
        {
          section: "Key Ayurvedic Ingredients (18-Herb Formula)",
          name: "12 Additional Proprietary Ayurvedic Botanicals (Non-GMO, Gluten-Free)",
          strength: null,
          unit: null,
        },
      ],
    },
    {
      slug: "ltop-max-fever-syrup",
      sku: "USA-LTOPMAX-SYP",
      name: "LTOP-MAX FEVER SYRUP",
      genericName: "Ayurvedic Proprietary Medicine (200 ml)",
      productType: "Ayurvedic Proprietary Medicine",
      dosageForm: "Syrup",
      category: "Ayurvedic Immunity & Fever Care",
      packSize: "200 ml Bottle",
      mrpLabel: "₹230 / 200 ml",
      mrpAmount: 230,
      primaryImageUrl: "/images/products/ltop-max-fever-syrup.png",
      shortSummary:
        "Ayurvedic proprietary herbal syrup (200 ml) formulated with Papaya (1200 mg), Mandukaparni (400 mg), Goat Milk (6 ml), Zeera (210 mg), Tulsi, Harsingar, Giloy, Kutki, and Kalmegh.",
      description:
        "LTOP MAX Fever Syrup is an Ayurvedic proprietary formulation combining Carica papaya, Mandukaparni, Goat milk, Zeera, Tulsi, Harsingar, Amla, Neem, Kutki, Giloy, Kalmegh, Trikatu, Punarnava, and supporting herbs in a 200 ml bottle.",
      indications:
        "Packaged indications include Typhoid, Malaria, Dengue, Chikungunya, Body Pain, Cold, Flu & All Types of Fever support.",
      dosageInstructions: "5 ml in a glass of lukewarm water twice a day, or as directed by the physician.",
      storageInstructions:
        "Shake the bottle well before use. Store in a cool and dry place away from direct sunlight. Do not refrigerate. Keep out of reach of children. Do not consume if any foreign particle is visible in the container.",
      regulatoryInfo:
        "Ayurvedic Proprietary Medicine. Mfg. Lic. No.: 926/AY-PB. Note: As an Ayurvedic product, flavour, colour and texture may change over time without affecting product efficacy.",
      manufacturerInfo:
        "Manufactured in India by: OM SAI HEALTHCARE (An ISO 9001:2015 & WHO-GMP Certified Company), Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab 140201 | Marketed by: USA PHARMA (Unique System Association), Sahastradhara Road, Dehradun - 248001, Uttarakhand",
      verificationNote:
        "Verified from official LTOP MAX Fever Syrup 200ml box artwork and composition panel (Mfg. Lic. No. 926/AY-PB, M.R.P. ₹230.00).",
      ingredients: [
        { section: "Composition (Each 10 ml Contains)", name: "Papaya (Carica papaya)", strength: "1200", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Mandukaparni (Centella asiatica)", strength: "400", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Zeera (Cuminum cyminum)", strength: "210", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Tulsi (Ocimum sanctum)", strength: "200", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Harsingar (Nyctanthes arbor-tristis)", strength: "200", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Amla (Emblica officinalis)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Indian Pennywort (Hydrocotyle asiatica)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Neem (Azadirachta indica)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Kutki (Picrorhiza kurroa)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Barley (Hordeum vulgare)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Aloe (Aloe barbadensis)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Katphala (Myrica esculenta)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Giloy (Tinospora cordifolia)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Kiwi (Actinidia deliciosa)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Haritaki (Terminalia chebula)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Punarnava (Boerhavia diffusa)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Kalmegh (Andrographis paniculata)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Oregano (Origanum vulgare)", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Sambucus", strength: "100", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Trikatu", strength: "60", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Harad (Terminalia chebula)", strength: "60", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Methi (Trigonella foenum graecum)", strength: "25", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Black Pepper (Piper nigrum)", strength: "20", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Long Pepper (Piper longum)", strength: "20", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Ginger (Zingiber officinale)", strength: "20", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Saunf (Foeniculum vulgare)", strength: "15", unit: "mg" },
        { section: "Composition (Each 10 ml Contains)", name: "Goat Milk", strength: "6", unit: "ml" },
        {
          section: "Preservatives & Excipients",
          name: "Polypropylene glycol (2.0 ml), Sodium benzoate (30 mg), Methyl sodium (15 mg), Propyl sodium paraben (3 mg), Excipients q.s.",
          strength: null,
          unit: null,
        },
      ],
    },
    {
      slug: "cacjo-gold-women-syrup",
      sku: "USA-CACJOW-SYP",
      name: "CACJO-GOLD WOMEN SYRUP",
      genericName: "Herbal Uterine Tonic — Ayurvedic Proprietary Medicine (200 ml)",
      productType: "Ayurvedic Proprietary Medicine",
      dosageForm: "Syrup",
      category: "Women Health & Herbal Uterine Tonic",
      packSize: "200 ml Bottle",
      mrpLabel: "₹220 / 200 ml",
      mrpAmount: 220,
      primaryImageUrl: "/images/products/cacjo-gold-women-syrup.png",
      shortSummary:
        "Ayurvedic proprietary herbal uterine tonic (200 ml) for women health & beauty with Ashok (1500 mg), Ashwagandha (1000 mg), Putrajeevak (1000 mg), Nagmotha (1000 mg), Jatamasi, Lodhra, and Shatavar.",
      description:
        "CACJO GOLD Women Syrup is an Ayurvedic proprietary herbal uterine tonic formulated with 53 aqueous botanical extracts led by Ashok, Ashwagandha, Putrajeevak, Nagmotha, Jatamasi, Lodhra, Nagkesar, Tagar, and Yastimadhu, alongside herbal extracts, powders, and oils in a caramel-coloured, mixed-fruit flavoured base (200 ml).",
      indications: "An ideal women tonic, beneficial in menstrual disorders (For Women Health & Beauty).",
      dosageInstructions: "1 or 2 tablespoonfuls thrice a day or as directed by the healthcare expert.",
      storageInstructions:
        "Store in a cool, dark place at a temperature not exceeding 25°C. Keep bottle well closed after each use. Shake well before use. Keep out of reach of children.",
      regulatoryInfo:
        "Ayurvedic Proprietary Medicine. Mfg. Lic. No.: (926/AY-PB). Best Before 36 Months from Manufacture. Book Ref: *API *AFI Bhavaprakasa Bhalnighanturatnakar P.",
      manufacturerInfo:
        "Manufactured in India by: OM SAI HEALTHCARE (An ISO 9001:2015 & WHO-GMP Certified Company), Plot No. 22, Sector 4, Mubarakpur, S.A.S Nagar, Mohali, Derabassi, Punjab 140201 | Marketed by: USA PHARMA (Unique System Association), Sahastradhara Road, Dehradun - 248001, Uttarakhand",
      verificationNote:
        "Verified from official CACJO GOLD Women Syrup 200ml box artwork, composition panel, and side panel (Mfg. Lic. No. 926/AY-PB, M.R.P. ₹220.00).",
      ingredients: [
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Ashok", strength: "1500", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Ashwagandha", strength: "1000", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Putrajeevak", strength: "1000", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Nagmotha", strength: "1000", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Jatamasi", strength: "750", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Lodhra", strength: "500", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Nagkesar", strength: "500", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Tagar", strength: "500", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Yastimadhu", strength: "500", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Manjistha", strength: "450", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Jivanti", strength: "200", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Palash", strength: "200", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Kush", strength: "200", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Khun Kharaba", strength: "200", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Daruharidra", strength: "150", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Chandershur", strength: "150", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Priyangu", strength: "150", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Tulsi", strength: "150", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Sigru", strength: "150", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Haridra", strength: "120", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Saunt", strength: "120", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Motha", strength: "120", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Shatavar", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Chaulai", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Majuphal", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Reetha", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Gajpippali", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Vata Jata", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Har Singar", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Kela", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Gudhal", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Bathua", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Jira", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Anar", strength: "100", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Sheetal Chini", strength: "60", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Hirabol", strength: "60", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Dhai", strength: "60", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Agnimanth", strength: "60", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Pushkar", strength: "60", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Ghrit Kumari", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Karpas", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Mooli", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Gajar", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Methi", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Doob", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Ajwain", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Mochras", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Samunder Phal", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Jamund", strength: "50", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Amira Beej Majja", strength: "30", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Ulalkambal", strength: "30", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Netrabala", strength: "30", unit: "mg" },
        { section: "A. Aqueous Extracts (Each 10 ml Contains)", name: "Kali Mirch", strength: "20", unit: "mg" },
        { section: "B. Extracts", name: "Shahtoot", strength: "10", unit: "mg" },
        { section: "B. Extracts", name: "Jamun", strength: "50", unit: "mg" },
        { section: "C. Powders", name: "Sudh Tankan", strength: "50", unit: "mg" },
        { section: "C. Powders", name: "Sphatika Shudh", strength: "150", unit: "mg" },
        { section: "C. Powders", name: "Hing Sudh", strength: "7.5", unit: "mg" },
        { section: "D. Oils", name: "Makai Ankur", strength: "0.02", unit: "ml" },
        { section: "D. Oils", name: "Ectun Taila (Olive)", strength: "0.02", unit: "ml" },
        {
          section: "Other Ingredients & Excipients",
          name: "Excipients q.s. (Colour: Caramel, Flavour: Mix Fruit), Sodium Benzoate, Methylparaben, Propylparaben, MPS, PPS, Sodium Methylparaben, Sodium Propylparaben",
          strength: null,
          unit: null,
        },
      ],
    },
  ];

  for (const prod of verifiedProducts) {
    const existing = await prisma.product.findUnique({ where: { slug: prod.slug } });
    if (!existing) {
      const created = await prisma.product.create({
        data: {
          slug: prod.slug,
          sku: prod.sku,
          name: prod.name,
          genericName: prod.genericName ?? null,
          productType: prod.productType,
          dosageForm: prod.dosageForm,
          category: prod.category,
          packSize: prod.packSize,
          mrpLabel: prod.mrpLabel,
          mrpAmount: prod.mrpAmount,
          primaryImageUrl: prod.primaryImageUrl,
          shortSummary: prod.shortSummary,
          description: prod.description,
          indications: prod.indications ?? null,
          dosageInstructions: prod.dosageInstructions ?? null,
          storageInstructions: prod.storageInstructions ?? null,
          regulatoryInfo: prod.regulatoryInfo ?? null,
          manufacturerInfo: prod.manufacturerInfo ?? null,
          verificationNote: prod.verificationNote,
          approvalStatus: "APPROVED",
          isPublished: true,
          approvedAt: new Date(),
          approvedById: adminUser.id,
          publishedAt: new Date(),
          createdById: adminUser.id,
          updatedById: adminUser.id,
          ingredients: {
            create: prod.ingredients.map((ing, idx) => ({
              section: ing.section,
              name: ing.name,
              strength: ing.strength,
              unit: ing.unit,
              sortOrder: idx,
            })),
          },
          images: {
            create: [
              {
                url: prod.primaryImageUrl,
                altText: `${prod.name} - USA Pharma verified product packaging`,
                isPrimary: true,
                sortOrder: 0,
              },
            ],
          },
          auditLogs: {
            create: [
              {
                actorId: adminUser.id,
                action: "APPROVED",
                notes: "Initial verified catalog import from https://usapharma.co.in/",
                newSnapshot: JSON.stringify({
                  name: prod.name,
                  packSize: prod.packSize,
                  mrpLabel: prod.mrpLabel,
                  ingredientCount: prod.ingredients.length,
                }),
              },
            ],
          },
        },
      });
      console.log(`Seeded verified product: ${created.name}`);
    }
  }

  // 5. Seed Doctors & Chemists (CRM master records for field-force operations)
  const existingDoctorsCount = await prisma.doctorChemist.count();
  let seededPartners: { id: string; type: string; territoryId: string | null }[] = [];
  if (existingDoctorsCount === 0) {
    const partnerDefs = [
      {
        type: "DOCTOR",
        name: "Dr. R. K. Joshi",
        specialtyOrStoreType: "General Physician",
        qualification: "MBBS, MD",
        clinicOrFirmName: "Doon Care Clinic",
        phone: "+91-94120-11223",
        address: "Sahastradhara Road, Dehradun",
        city: "Dehradun",
        territoryId: territories["UK-DDN-CTRL"],
        registrationNumber: "UKMC-10482",
      },
      {
        type: "DOCTOR",
        name: "Dr. Meenakshi Rawat",
        specialtyOrStoreType: "Orthopedics",
        qualification: "MBBS, MS (Ortho)",
        clinicOrFirmName: "Himalayan Bone & Joint Centre",
        phone: "+91-94120-44556",
        address: "Rajpur Road, Dehradun",
        city: "Dehradun",
        territoryId: territories["UK-DDN-CTRL"],
        registrationNumber: "UKMC-11890",
      },
      {
        type: "CHEMIST",
        name: "Garhwal Medical Store",
        specialtyOrStoreType: "Retail Pharmacy",
        clinicOrFirmName: "Garhwal Medical Store",
        phone: "+91-94120-77889",
        address: "IT Park Crossing, Sahastradhara Road",
        city: "Dehradun",
        territoryId: territories["UK-DDN-CTRL"],
        registrationNumber: "DL-UK-DDN-2021-412",
      },
      {
        type: "STOCKIST",
        name: "Shivalik Pharma Distributors",
        specialtyOrStoreType: "Wholesale Stockist",
        clinicOrFirmName: "Shivalik Pharma Distributors",
        phone: "+91-94120-99001",
        address: "Ballupur Chowk, Dehradun",
        city: "Dehradun",
        territoryId: territories["UK-DDN-WEST"],
        registrationNumber: "DL-UK-DDN-2020-119",
      },
      {
        type: "DOCTOR",
        name: "Dr. Kavita Rao",
        specialtyOrStoreType: "Internal Medicine",
        qualification: "MBBS, DNB",
        clinicOrFirmName: "Jayanagar Health Polyclinic",
        phone: "+91-98450-11220",
        address: "4th Block, Jayanagar",
        city: "Bengaluru",
        territoryId: territories["KA-BLR-SOUTH"],
        registrationNumber: "KMC-88421",
      },
    ];
    for (const p of partnerDefs) {
      const created = await prisma.doctorChemist.create({ data: p });
      seededPartners.push({ id: created.id, type: created.type, territoryId: created.territoryId });
    }
  } else {
    seededPartners = await prisma.doctorChemist.findMany({ select: { id: true, type: true, territoryId: true } });
  }

  // 6. Seed Visit Assignments, Targets, Attendance & Visit Reports
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = now.toISOString().slice(0, 7);

  for (const empId of Object.values(empProfiles)) {
    await prisma.employeeTarget.upsert({
      where: { employeeId_monthKey: { employeeId: empId, monthKey } },
      update: {},
      create: {
        employeeId: empId,
        monthKey,
        plannedVisitsTarget: 160,
        doctorVisitsTarget: 100,
        chemistVisitsTarget: 60,
        notes: "Monthly territory coverage goal — only approved visit reports count toward achievement.",
      },
    });
  }

  const existingAssignments = await prisma.visitAssignment.count();
  if (existingAssignments === 0 && seededPartners.length >= 3) {
    const rahulId = empProfiles["EMP-DDN-01"];
    const priyaId = empProfiles["EMP-DDN-02"];
    const arjunId = empProfiles["EMP-BLR-01"];

    // Today's pending assignments for Rahul
    await prisma.visitAssignment.create({
      data: {
        employeeId: rahulId,
        doctorChemistId: seededPartners[0].id,
        territoryId: seededPartners[0].territoryId,
        assignedDate: now,
        priority: "HIGH",
        objective: "Introduce V41 Multivitamin Tablet and IDN PLUS LT Syrup composition sheet.",
        status: "PENDING",
        assignedById: adminUser.id,
      },
    });

    await prisma.visitAssignment.create({
      data: {
        employeeId: rahulId,
        doctorChemistId: seededPartners[2].id,
        territoryId: seededPartners[2].territoryId,
        assignedDate: now,
        priority: "NORMAL",
        objective: "Check retail availability of V41-BOSTR Syrup and DOLR-PRO Capsule.",
        status: "PENDING",
        assignedById: adminUser.id,
      },
    });

    // Submitted + Approved historical visit for Rahul
    const approvedAssignment = await prisma.visitAssignment.create({
      data: {
        employeeId: rahulId,
        doctorChemistId: seededPartners[1].id,
        territoryId: seededPartners[1].territoryId,
        assignedDate: new Date(now.getTime() - 86400000),
        priority: "HIGH",
        objective: "Detail CACJO-GOLD Tablet to Orthopedics clinic.",
        status: "APPROVED",
        assignedById: adminUser.id,
      },
    });

    await prisma.visitReport.create({
      data: {
        assignmentId: approvedAssignment.id,
        employeeId: rahulId,
        doctorChemistId: seededPartners[1].id,
        visitDate: new Date(now.getTime() - 86400000),
        checkInTime: "11:15 AM",
        locationNote: "Rajpur Road, Dehradun",
        feedback: "Doctor reviewed CACJO-GOLD Tablet composition and requested pack availability details at nearby chemists.",
        remarks: "Positive engagement; follow up next week with stockist confirmation.",
        productsDetailed: JSON.stringify(["CACJO-GOLD TABLET", "V41 MULTIVITAMIN TABLET"]),
        samplesGiven: "Product literature card",
        followUpDate: new Date(now.getTime() + 7 * 86400000),
        approvalStatus: "APPROVED",
        reviewedById: adminUser.id,
        reviewedAt: now,
        reviewComment: "Verified and approved.",
      },
    });

    // Pending approval visit report for Priya
    const pendingAssignment = await prisma.visitAssignment.create({
      data: {
        employeeId: priyaId,
        doctorChemistId: seededPartners[3].id,
        territoryId: seededPartners[3].territoryId,
        assignedDate: now,
        priority: "NORMAL",
        objective: "Wholesale stockist order follow-up in Dehradun West.",
        status: "SUBMITTED",
        assignedById: adminUser.id,
      },
    });

    await prisma.visitReport.create({
      data: {
        assignmentId: pendingAssignment.id,
        employeeId: priyaId,
        doctorChemistId: seededPartners[3].id,
        visitDate: now,
        checkInTime: "10:30 AM",
        locationNote: "Ballupur Chowk, Dehradun",
        feedback: "Met wholesale manager regarding IDN PLUS TABLET and V41-BOSTR SYRUP dispatch schedule.",
        remarks: "Awaiting admin approval before counting toward monthly target.",
        productsDetailed: JSON.stringify(["IDN PLUS TABLET", "V41-BOSTR SYRUP"]),
        approvalStatus: "PENDING",
      },
    });

    // Assignment for Arjun in Bangalore
    await prisma.visitAssignment.create({
      data: {
        employeeId: arjunId,
        doctorChemistId: seededPartners[4].id,
        territoryId: seededPartners[4].territoryId,
        assignedDate: now,
        priority: "HIGH",
        objective: "Physician detailing for DOLR-PRO CAPSULE and IDN PLUS LT SYRUP.",
        status: "PENDING",
        assignedById: adminUser.id,
      },
    });

    await prisma.attendanceLog.upsert({
      where: { employeeId_dateKey: { employeeId: rahulId, dateKey: todayKey } },
      update: {},
      create: {
        employeeId: rahulId,
        dateKey: todayKey,
        checkInAt: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 30),
        status: "FIELD_WORK",
        workLocation: "Dehradun Central — Sahastradhara Road",
        notes: "Morning field schedule started on time.",
      },
    });
  }

  // 7. Seed Verified CMS SiteContent (sourced directly from usapharma.co.in)
  const cmsSections = [
    {
      key: "home.hero",
      title: "Homepage Hero & Brand Positioning",
      content: JSON.stringify({
        brandName: "USA PHARMA",
        tagline: "Complementing Your Healing Touch",
        headline: "Innovative Medicinal Preparations for a Healthier Tomorrow",
        subheadline:
          "Where cutting-edge science meets uncompromised quality. Dedicated to reliable, safe, and effective pharmaceutical and nutraceutical formulations.",
        ctaPrimaryText: "Explore Our Products",
        ctaSecondaryText: "Business Enquiry",
      }),
    },
    {
      key: "about.company",
      title: "About USA Pharma",
      content: JSON.stringify({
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
            description: "We put patients and healthcare providers at the heart of everything we do.",
          },
        ],
      }),
    },
    {
      key: "quality.assurance",
      title: "Quality Assurance & Product Verification Governance",
      content: JSON.stringify({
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
      }),
    },
    {
      key: "contact.offices",
      title: "Contact & Office Locations",
      content: JSON.stringify({
        email: "usapharma07@gmail.com",
        operationsAddress: "Sahastradhara Road, Dehradun - 248001, Uttarakhand",
        headOffice: "Bangalore (Head Office)",
        businessHours: "Monday – Saturday, 9:30 AM – 6:30 PM IST",
        enquiryPrompt: "If you have any questions regarding our products, distribution, or partnerships, please get in touch with us.",
      }),
    },
  ];

  for (const sec of cmsSections) {
    await prisma.siteContent.upsert({
      where: { key: sec.key },
      update: { title: sec.title, content: sec.content },
      create: { ...sec, updatedById: adminUser.id },
    });
  }

  // 8. Seed a Sample Business Enquiry
  const enquiryCount = await prisma.contactEnquiry.count();
  if (enquiryCount === 0) {
    await prisma.contactEnquiry.create({
      data: {
        name: "Dr. Anurag Negi",
        email: "anurag.negi@example.com",
        phone: "+91-97580-12345",
        organization: "Doon Valley Healthcare",
        enquiryType: "PRODUCT_ENQUIRY",
        subject: "Stockist availability in Dehradun & Haridwar",
        message: "Please share wholesale distributor contact details for V41 Multivitamin Tablet and CACJO-GOLD Tablet in Dehradun.",
        status: "NEW",
      },
    });
  }

  console.log("USA Pharma database seeding completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
