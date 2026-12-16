import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { issueAuthToken } from "../src/lib/tokens";
import { getSiteUrl } from "../src/lib/env";
import { buildAccountInviteEmail } from "../src/lib/email-templates";
import { sendTransactionalEmail } from "../src/lib/email";

const prisma = new PrismaClient();

async function bootstrapAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || "USA Pharma Administrator";
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();

  if (!email) {
    console.error("Set BOOTSTRAP_ADMIN_EMAIL (and optionally BOOTSTRAP_ADMIN_PASSWORD) in your environment.");
    process.exit(1);
  }

  const adminRole = await prisma.role.findUnique({ where: { code: "ADMIN" } });
  if (!adminRole) {
    console.error("ADMIN role missing. Run database migrations and seed master data first.");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !password) {
    console.log(`Admin account already exists for ${email}. Pass BOOTSTRAP_ADMIN_PASSWORD to rotate password.`);
    return;
  }

  if (password) {
    const passwordHash = await hashPassword(password);
    const now = new Date();
    await prisma.user.upsert({
      where: { email },
      update: {
        name,
        passwordHash,
        roleId: adminRole.id,
        status: "ACTIVE",
        isActive: true,
        emailVerifiedAt: now,
        activatedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      create: {
        email,
        employeeCode: "ADMIN-001",
        name,
        passwordHash,
        roleId: adminRole.id,
        status: "ACTIVE",
        isActive: true,
        emailVerifiedAt: now,
        activatedAt: now,
      },
    });
    console.log(`Bootstrapped ACTIVE admin account for ${email}.`);
    return;
  }

  // No password supplied: invite mode via email activation link
  const user = await prisma.user.create({
    data: {
      email,
      employeeCode: "ADMIN-001",
      name,
      passwordHash: null,
      roleId: adminRole.id,
      status: "INVITED",
      isActive: false,
      invitedAt: new Date(),
    },
  });

  const issued = await issueAuthToken({
    userId: user.id,
    purpose: "ACCOUNT_INVITE",
    ttlMinutes: 48 * 60,
    withOtp: true,
  });

  const activateUrl = `${getSiteUrl()}/activate?token=${encodeURIComponent(issued.rawToken)}`;
  const mail = buildAccountInviteEmail({
    name,
    roleName: adminRole.name,
    employeeCode: "ADMIN-001",
    activateUrl,
    otp: issued.otp || "",
    expiresHours: 48,
  });

  await sendTransactionalEmail({
    to: email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });

  console.log(`Sent admin activation invitation to ${email}.`);
}

bootstrapAdmin()
  .catch((err) => {
    console.error("Bootstrap admin error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
