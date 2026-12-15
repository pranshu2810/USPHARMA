import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import {
  createUserSession,
  getRequestClientMeta,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier.toLowerCase() },
          { employeeCode: identifier.toUpperCase() },
          { employeeCode: identifier },
        ],
      },
      include: {
        role: true,
        employeeProfile: { include: { territory: true } },
      },
    });

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email/employee code or password." }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Account is deactivated. Contact your USA Pharma administrator." },
        { status: 403 }
      );
    }

    const meta = await getRequestClientMeta();
    const { token, expiresAt } = await createUserSession(user.id, meta);
    await setSessionCookie(token, expiresAt);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await logAudit({
      actorId: user.id,
      entityType: "User",
      entityId: user.id,
      action: "LOGIN",
      summary: `${user.name} (${user.role.code}) signed in`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        employeeCode: user.employeeCode,
        roleCode: user.role.code,
        roleName: user.role.name,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Unable to process sign-in request." }, { status: 500 });
  }
}
