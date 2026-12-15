import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, createUserSession, getSessionFromToken } from "@/lib/auth";
import { hasPermission, parsePermissions } from "@/lib/permissions";
import { saveUploadedProductImage, sanitizeStoredFilename } from "@/lib/upload";
import { contactEnquirySchema, productCreateUpdateSchema } from "@/lib/validators";

const createdIds: {
  products: string[];
  enquiries: string[];
  visitReports: string[];
  sessions: string[];
} = {
  products: [],
  enquiries: [],
  visitReports: [],
  sessions: [],
};

afterAll(async () => {
  if (createdIds.visitReports.length > 0) {
    await prisma.visitReport.deleteMany({ where: { id: { in: createdIds.visitReports } } });
  }
  if (createdIds.products.length > 0) {
    await prisma.product.deleteMany({ where: { id: { in: createdIds.products } } });
  }
  if (createdIds.enquiries.length > 0) {
    await prisma.contactEnquiry.deleteMany({ where: { id: { in: createdIds.enquiries } } });
  }
  if (createdIds.sessions.length > 0) {
    await prisma.session.deleteMany({ where: { tokenHash: { not: "" }, id: { in: createdIds.sessions } } });
  }
  await prisma.$disconnect();
});

describe("USA Pharma Security & Governance Tests", () => {
  it("hashes and verifies passwords with scrypt constant-time comparison", () => {
    const hash = hashPassword("PharmaSecure#2026");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("PharmaSecure#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("enforces strictly 2 authenticated roles (ADMIN, EMPLOYEE) alongside unauthenticated public viewers", async () => {
    const roles = await prisma.role.findMany({ orderBy: { code: "asc" } });
    expect(roles.map((r) => r.code)).toEqual(["ADMIN", "EMPLOYEE"]);

    const admin = await prisma.user.findUnique({
      where: { email: "admin@usapharma.co.in" },
      include: { role: true },
    });
    expect(admin).not.toBeNull();
    if (!admin) return;

    const { token } = await createUserSession(admin.id, {
      userAgent: "vitest",
      ipAddress: "127.0.0.1",
    });

    const ctx = await getSessionFromToken(token);
    expect(ctx).not.toBeNull();
    expect(ctx?.user.email).toBe("admin@usapharma.co.in");
    expect(ctx?.user.roleCode).toBe("ADMIN");
    expect(hasPermission(ctx?.user.permissions ?? [], "products:approve")).toBe(true);
    expect(hasPermission(ctx?.user.permissions ?? [], "products:delete")).toBe(true);
    expect(hasPermission(ctx?.user.permissions ?? [], "employees:delete")).toBe(true);
    expect(hasPermission(ctx?.user.permissions ?? [], "doctors:delete")).toBe(true);
    if (ctx) createdIds.sessions.push(ctx.sessionId);

    const empRole = await prisma.role.findUnique({ where: { code: "EMPLOYEE" } });
    const empPerms = parsePermissions(empRole?.permissions);
    expect(hasPermission(empPerms, "visits:self")).toBe(true);
    expect(hasPermission(empPerms, "products:publish")).toBe(false);
    expect(hasPermission(empPerms, "employees:delete")).toBe(false);
  });

  it("keeps seeded verified products published and blocks unapproved drafts from public query", async () => {
    const publicProducts = await prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true },
    });
    expect(publicProducts.length).toBeGreaterThanOrEqual(6);

    const draft = await prisma.product.create({
      data: {
        slug: `test-unapproved-${Date.now()}`,
        name: "TEST DRAFT PRODUCT",
        dosageForm: "Tablet",
        category: "Medicine",
        approvalStatus: "DRAFT",
        isPublished: false,
      },
    });
    createdIds.products.push(draft.id);

    const visibleDraft = await prisma.product.findFirst({
      where: { id: draft.id, approvalStatus: "APPROVED", isPublished: true },
    });
    expect(visibleDraft).toBeNull();

    // Verify permanent deletion removes product cleanly
    await prisma.product.delete({ where: { id: draft.id } });
    createdIds.products = createdIds.products.filter((pid) => pid !== draft.id);
    const deletedCheck = await prisma.product.findUnique({ where: { id: draft.id } });
    expect(deletedCheck).toBeNull();
  });

  it("supports admin editing and cascading deletion of employees and doctors/chemists", async () => {
    const empRole = await prisma.role.findUnique({ where: { code: "EMPLOYEE" } });
    expect(empRole).not.toBeNull();
    if (!empRole) return;

    const tempUser = await prisma.user.create({
      data: {
        email: `temp.emp.${Date.now()}@usapharma.co.in`,
        employeeCode: `TMP-${Date.now()}`,
        name: "Temp Officer",
        passwordHash: hashPassword("TempPass@2026"),
        roleId: empRole.id,
      },
    });
    const tempEmp = await prisma.employeeProfile.create({
      data: { userId: tempUser.id, designation: "Field Officer" },
    });
    const tempDoc = await prisma.doctorChemist.create({
      data: { type: "DOCTOR", name: "Dr. Temp Test", city: "Dehradun" },
    });

    await prisma.doctorChemist.update({
      where: { id: tempDoc.id },
      data: { name: "Dr. Temp Updated", city: "Rishikesh" },
    });
    const updatedDoc = await prisma.doctorChemist.findUnique({ where: { id: tempDoc.id } });
    expect(updatedDoc?.name).toBe("Dr. Temp Updated");

    await prisma.visitReport.create({
      data: {
        employeeId: tempEmp.id,
        doctorChemistId: tempDoc.id,
        visitDate: new Date(),
        feedback: "Cascade deletion check",
        approvalStatus: "PENDING",
      },
    });

    await prisma.doctorChemist.delete({ where: { id: tempDoc.id } });
    await prisma.user.delete({ where: { id: tempUser.id } });

    expect(await prisma.employeeProfile.findUnique({ where: { id: tempEmp.id } })).toBeNull();
    expect(await prisma.doctorChemist.findUnique({ where: { id: tempDoc.id } })).toBeNull();
  });

  it("validates product schema and enforces only APPROVED visits count toward approved performance", async () => {
    const valid = productCreateUpdateSchema.safeParse({
      name: "V41 Test Medicine",
      slug: "v41-test-medicine",
      dosageForm: "Tablet",
      category: "Medicine",
    });
    expect(valid.success).toBe(true);

    const emp = await prisma.employeeProfile.findFirst({
      include: { user: true },
    });
    const partner = await prisma.doctorChemist.findFirst();
    expect(emp).not.toBeNull();
    expect(partner).not.toBeNull();
    if (!emp || !partner) return;

    const beforeApproved = await prisma.visitReport.count({
      where: { employeeId: emp.id, approvalStatus: "APPROVED" },
    });

    const pendingReport = await prisma.visitReport.create({
      data: {
        employeeId: emp.id,
        doctorChemistId: partner.id,
        visitDate: new Date(),
        feedback: "Test pending visit report",
        approvalStatus: "PENDING",
      },
    });
    createdIds.visitReports.push(pendingReport.id);

    const afterPendingApproved = await prisma.visitReport.count({
      where: { employeeId: emp.id, approvalStatus: "APPROVED" },
    });
    expect(afterPendingApproved).toBe(beforeApproved);

    await prisma.visitReport.update({
      where: { id: pendingReport.id },
      data: { approvalStatus: "APPROVED", reviewedAt: new Date() },
    });

    const afterApproval = await prisma.visitReport.count({
      where: { employeeId: emp.id, approvalStatus: "APPROVED" },
    });
    expect(afterApproval).toBe(beforeApproved + 1);
  });

  it("rejects spoofed non-image uploads and path traversal filenames", async () => {
    expect(sanitizeStoredFilename("../secret.env")).toBeNull();
    expect(sanitizeStoredFilename("valid-uuid-123.png")).toBe("valid-uuid-123.png");

    const fakePng = new File([Buffer.from("NOT_A_REAL_PNG")], "evil.png", {
      type: "image/png",
    });
    await expect(saveUploadedProductImage(fakePng)).rejects.toThrow(/Invalid image file signature/);
  });

  it("validates and stores customer enquiries", async () => {
    const parsed = contactEnquirySchema.safeParse({
      name: "Dr. Test Partner",
      email: "partner@example.com",
      enquiryType: "BUSINESS_PARTNERSHIP",
      subject: "Dehradun Stockist Enquiry",
      message: "Looking for verified product distribution information in Dehradun.",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const created = await prisma.contactEnquiry.create({
      data: {
        ...parsed.data,
        status: "NEW",
      },
    });
    createdIds.enquiries.push(created.id);
    expect(created.status).toBe("NEW");
  });
});
