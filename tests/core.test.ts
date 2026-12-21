import crypto from "node:crypto";
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  verifyPassword,
  createUserSession,
  getSessionFromToken,
  revokeAllUserSessions,
} from "@/lib/auth";
import { hasPermission, parsePermissions } from "@/lib/permissions";
import { saveUploadedProductImage, sanitizeStoredFilename } from "@/lib/upload";
import {
  contactEnquirySchema,
  productCreateUpdateSchema,
  readJsonWithLimit,
} from "@/lib/validators";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  buildWebsiteJsonLd,
  clampDescription,
} from "@/lib/seo";
import {
  issueAuthToken,
  consumeAuthTokenByRawToken,
  consumeAuthTokenByOtp,
} from "@/lib/tokens";
import { consumeRateLimit, clearRateLimit } from "@/lib/rate-limit";
import { createCsrfToken, isValidCsrfToken } from "@/lib/csrf";
import {
  sendTransactionalEmail,
  getTestEmailOutbox,
  clearTestEmailOutbox,
} from "@/lib/email";
import {
  buildAccountInviteEmail,
  buildPasswordResetEmail,
} from "@/lib/email-templates";

const createdIds: {
  products: string[];
  enquiries: string[];
  visitReports: string[];
  sessions: string[];
  users: string[];
  rateKeys: string[];
} = {
  products: [],
  enquiries: [],
  visitReports: [],
  sessions: [],
  users: [],
  rateKeys: [],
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
    await prisma.session.deleteMany({ where: { id: { in: createdIds.sessions } } });
  }
  if (createdIds.users.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdIds.users } } });
  }
  for (const key of createdIds.rateKeys) {
    await clearRateLimit(key);
  }
  clearTestEmailOutbox();
  await prisma.$disconnect();
});

describe("USA Pharma Production Security, Auth & Governance Tests", () => {
  it("hashes and verifies passwords with Argon2id and detects legacy scrypt rehash", async () => {
    const hash = await hashPassword("PharmaSecure#2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);

    const ok = await verifyPassword("PharmaSecure#2026", hash);
    expect(ok.valid).toBe(true);
    expect(ok.needsRehash).toBe(false);

    const bad = await verifyPassword("WrongPassword#2026", hash);
    expect(bad.valid).toBe(false);

    const missing = await verifyPassword("Anything#2026", null);
    expect(missing.valid).toBe(false);

    // Legacy scrypt format verification should mark needsRehash=true
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("LegacyPass#2026", salt, 64).toString("hex");
    const legacyHash = `scrypt$${salt}$${derived}`;
    const legacyCheck = await verifyPassword("LegacyPass#2026", legacyHash);
    expect(legacyCheck.valid).toBe(true);
    expect(legacyCheck.needsRehash).toBe(true);
  });

  it("issues single-use invitation links, delivers emails, and prevents replay", async () => {
    clearTestEmailOutbox();
    const empRole = await prisma.role.findUnique({ where: { code: "EMPLOYEE" } });
    expect(empRole).not.toBeNull();
    if (!empRole) return;

    const invitedUser = await prisma.user.create({
      data: {
        email: `invite.test.${Date.now()}@usapharma.co.in`,
        employeeCode: `INV-${Date.now()}`,
        name: "Invited Test Officer",
        passwordHash: null,
        roleId: empRole.id,
        status: "INVITED",
        isActive: false,
        invitedAt: new Date(),
      },
    });
    createdIds.users.push(invitedUser.id);

    const issued = await issueAuthToken({
      userId: invitedUser.id,
      purpose: "ACCOUNT_INVITE",
      ttlMinutes: 60,
      withOtp: true,
    });
    expect(issued.otp).toMatch(/^\d{6}$/);

    const email = buildAccountInviteEmail({
      name: invitedUser.name,
      roleName: empRole.name,
      employeeCode: invitedUser.employeeCode,
      activateUrl: `http://localhost:3000/activate?token=${issued.rawToken}`,
      otp: issued.otp || "",
      expiresHours: 1,
    });
    const sendResult = await sendTransactionalEmail({
      to: invitedUser.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
    expect(sendResult.delivered).toBe(true);
    expect(getTestEmailOutbox().length).toBe(1);
    expect(getTestEmailOutbox()[0]?.to).toBe(invitedUser.email);

    // Consume invitation token once -> succeeds
    const firstUse = await consumeAuthTokenByRawToken({
      rawToken: issued.rawToken,
      purpose: "ACCOUNT_INVITE",
    });
    expect(firstUse.ok).toBe(true);

    // Replay same token -> rejected
    const replay = await consumeAuthTokenByRawToken({
      rawToken: issued.rawToken,
      purpose: "ACCOUNT_INVITE",
    });
    expect(replay.ok).toBe(false);
  });

  it("enforces OTP single-use, attempt limits, and revokes all sessions on reset", async () => {
    clearTestEmailOutbox();
    const empRole = await prisma.role.findUnique({ where: { code: "EMPLOYEE" } });
    if (!empRole) return;

    const user = await prisma.user.create({
      data: {
        email: `otp.test.${Date.now()}@usapharma.co.in`,
        employeeCode: `OTP-${Date.now()}`,
        name: "OTP Security User",
        passwordHash: await hashPassword("InitialStrong#2026"),
        roleId: empRole.id,
        status: "ACTIVE",
        isActive: true,
      },
    });
    createdIds.users.push(user.id);

    const sess = await createUserSession(user.id, { ipAddress: "127.0.0.1", userAgent: "vitest" });
    expect(await getSessionFromToken(sess.token)).not.toBeNull();

    const resetToken = await issueAuthToken({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      ttlMinutes: 15,
      withOtp: true,
      maxAttempts: 2,
    });

    const resetEmail = buildPasswordResetEmail({
      name: user.name,
      resetUrl: `http://localhost:3000/reset-password?token=${resetToken.rawToken}`,
      otp: resetToken.otp || "",
      expiresMinutes: 15,
    });
    await sendTransactionalEmail({
      to: user.email,
      subject: resetEmail.subject,
      html: resetEmail.html,
      text: resetEmail.text,
    });
    expect(getTestEmailOutbox().length).toBe(1);

    // Wrong OTP attempt 1
    const wrong1 = await consumeAuthTokenByOtp({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      otp: "000000",
    });
    expect(wrong1.ok).toBe(false);

    // Wrong OTP attempt 2 -> locks token
    const wrong2 = await consumeAuthTokenByOtp({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      otp: "111111",
    });
    expect(wrong2.ok).toBe(false);

    // Real OTP now rejected because maxAttempts=2 was exhausted
    const exhausted = await consumeAuthTokenByOtp({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      otp: resetToken.otp || "",
    });
    expect(exhausted.ok).toBe(false);

    // Issue fresh token and succeed, then revoke all sessions
    const freshToken = await issueAuthToken({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      ttlMinutes: 15,
      withOtp: true,
    });
    const success = await consumeAuthTokenByOtp({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      otp: freshToken.otp || "",
    });
    expect(success.ok).toBe(true);

    await revokeAllUserSessions(user.id);
    expect(await getSessionFromToken(sess.token)).toBeNull();
  });

  it("enforces database-backed rate limiting and signed CSRF tokens", async () => {
    const key = `test:rl:${Date.now()}`;
    createdIds.rateKeys.push(key);

    const r1 = await consumeRateLimit({ key, limit: 2, windowSeconds: 60, blockSeconds: 60 });
    const r2 = await consumeRateLimit({ key, limit: 2, windowSeconds: 60, blockSeconds: 60 });
    const r3 = await consumeRateLimit({ key, limit: 2, windowSeconds: 60, blockSeconds: 60 });

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThan(0);

    const csrf = createCsrfToken();
    expect(isValidCsrfToken(csrf)).toBe(true);
    expect(isValidCsrfToken(`${csrf}tampered`)).toBe(false);
  });

  it("enforces strictly 2 authenticated roles (ADMIN, EMPLOYEE) alongside unauthenticated public viewers", async () => {
    const roles = await prisma.role.findMany({ orderBy: { code: "asc" } });
    expect(roles.map((r) => r.code)).toEqual(["ADMIN", "EMPLOYEE"]);

    const adminRole = roles.find((r) => r.code === "ADMIN");
    expect(adminRole).toBeDefined();
    if (!adminRole) return;

    const tempAdmin = await prisma.user.create({
      data: {
        email: `rbac.admin.${Date.now()}@usapharma.co.in`,
        employeeCode: `ADM-${Date.now()}`,
        name: "RBAC Test Admin",
        passwordHash: await hashPassword("RbacAdmin#2026"),
        roleId: adminRole.id,
        status: "ACTIVE",
        isActive: true,
      },
    });
    createdIds.users.push(tempAdmin.id);

    const { token } = await createUserSession(tempAdmin.id, {
      userAgent: "vitest",
      ipAddress: "127.0.0.1",
    });

    const ctx = await getSessionFromToken(token);
    expect(ctx).not.toBeNull();
    expect(ctx?.user.email).toBe(tempAdmin.email);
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

    await prisma.product.delete({ where: { id: draft.id } });
    createdIds.products = createdIds.products.filter((pid) => pid !== draft.id);
    expect(await prisma.product.findUnique({ where: { id: draft.id } })).toBeNull();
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
        passwordHash: await hashPassword("TempPass@2026"),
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

    const emp = await prisma.employeeProfile.findFirst({ include: { user: true } });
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

  it("validates and stores customer enquiries with DPDP consent and rejects oversized payloads", async () => {
    const missingConsent = contactEnquirySchema.safeParse({
      name: "Dr. Test Partner",
      email: "partner@example.com",
      enquiryType: "BUSINESS_PARTNERSHIP",
      subject: "Dehradun Stockist Enquiry",
      message: "Looking for verified product distribution information in Dehradun.",
      consentAccepted: false,
    });
    expect(missingConsent.success).toBe(false);

    const parsed = contactEnquirySchema.safeParse({
      name: "Dr. Test Partner",
      email: "partner@example.com",
      enquiryType: "BUSINESS_PARTNERSHIP",
      subject: "Dehradun Stockist Enquiry",
      message: "Looking for verified product distribution information in Dehradun.",
      consentAccepted: true,
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const { consentAccepted: _consent, ...dbData } = parsed.data;
    const created = await prisma.contactEnquiry.create({
      data: {
        ...dbData,
        status: "NEW",
      },
    });
    createdIds.enquiries.push(created.id);
    expect(created.status).toBe("NEW");

    const hugeReq = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      body: JSON.stringify({ data: "x".repeat(40000) }),
    });
    const limitResult = await readJsonWithLimit(hugeReq, 32768);
    expect(limitResult.ok).toBe(false);
    if (!limitResult.ok) {
      expect(limitResult.status).toBe(413);
    }

    const webJsonLd = buildWebsiteJsonLd();
    expect(webJsonLd["@type"]).toBe("WebSite");
    const crumbs = buildBreadcrumbJsonLd([{ name: "Home", path: "/" }]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement[0]?.item).toBe(absoluteUrl("/"));

    const orgJsonLd = buildOrganizationJsonLd();
    expect(orgJsonLd["@type"]).toBe("Organization");
    expect(orgJsonLd.department.length).toBeGreaterThan(0);

    const productJsonLd = buildProductJsonLd({
      name: "V41 MULTIVITAMIN TABLET",
      slug: "v41-multivitamin-tablet",
      category: "Medicine",
      dosageForm: "Tablet",
      productType: "Nutraceutical Product",
      packSize: "1x10x10",
      sku: "USA-V41-TAB",
      shortSummary: "Verified multivitamin tablet formulation.",
      description: null,
      primaryImageUrl: "/images/products/v41-multivitamin-tablet.png",
    });
    expect(productJsonLd["@type"]).toBe("Product");
    expect("offers" in productJsonLd).toBe(false);
    expect("aggregateRating" in productJsonLd).toBe(false);

    const clamped = clampDescription("word ".repeat(50), 158);
    expect(clamped.length).toBeLessThanOrEqual(158);

    const contactNoIndex = buildPageMetadata({
      title: "Contact Us",
      description: "Contact USA Pharma desk.",
      path: "/contact",
      noIndex: true,
    });
    expect(contactNoIndex.robots).toEqual({ index: false, follow: true });
  });
});
