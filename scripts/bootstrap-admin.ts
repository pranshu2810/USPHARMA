import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { issueAuthToken } from "../src/lib/tokens";
import { getSiteUrl } from "../src/lib/env";
import { strongPasswordSchema } from "../src/lib/validators";
import { buildAccountInviteEmail } from "../src/lib/email-templates";
import { sendTransactionalEmail } from "../src/lib/email";

function loadDotEnvIfPresent() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
  }
}

loadDotEnvIfPresent();

const prisma = new PrismaClient();

async function getNextAdminCode(): Promise<string> {
  for (let i = 1; i <= 999; i++) {
    const code = `ADMIN-${String(i).padStart(3, "0")}`;
    const taken = await prisma.user.findUnique({ where: { employeeCode: code }, select: { id: true } });
    if (!taken) return code;
  }
  return `ADMIN-${Date.now()}`;
}

async function bootstrapAdmin() {
  let email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  let name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  let password = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();

  if (!email && input.isTTY) {
    const rl = readline.createInterface({ input, output });
    try {
      email = (await rl.question("Admin Email: ")).trim().toLowerCase();
      if (!name) {
        name = (await rl.question("Admin Name (default: USA Pharma Admin): ")).trim();
      }
      if (!password) {
        password = (
          await rl.question("Admin Password (min 8 chars, upper, lower, number, symbol): ")
        ).trim();
      }
    } finally {
      rl.close();
    }
  }

  name = name || "USA Pharma Administrator";

  if (!email || !email.includes("@")) {
    console.error("Valid BOOTSTRAP_ADMIN_EMAIL is required.");
    process.exit(1);
  }

  const adminRole = await prisma.role.findUnique({ where: { code: "ADMIN" } });
  if (!adminRole) {
    console.error("ADMIN role missing. Run database push and seed master data first.");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !password) {
    console.log(`Admin account already exists for ${email}. Pass BOOTSTRAP_ADMIN_PASSWORD to rotate password.`);
    return;
  }

  if (password) {
    const pwdCheck = strongPasswordSchema.safeParse(password);
    if (!pwdCheck.success) {
      console.error(`Weak password: ${pwdCheck.error.issues[0]?.message}`);
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);
    const now = new Date();
    const assignedCode = existing?.employeeCode || (await getNextAdminCode());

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
        employeeCode: assignedCode,
        name,
        passwordHash,
        roleId: adminRole.id,
        status: "ACTIVE",
        isActive: true,
        emailVerifiedAt: now,
        activatedAt: now,
      },
    });
    console.log(`Bootstrapped ACTIVE admin account for ${email} (${assignedCode}).`);
    return;
  }

  // No password supplied: invite mode via email activation link
  const assignedCode = await getNextAdminCode();
  const user = await prisma.user.create({
    data: {
      email,
      employeeCode: assignedCode,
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
    employeeCode: assignedCode,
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

  console.log(`Sent admin activation invitation to ${email} (${assignedCode}).`);
}

bootstrapAdmin()
  .catch((err) => {
    console.error("Bootstrap admin error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
