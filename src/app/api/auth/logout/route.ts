import { NextResponse } from "next/server";
import { getCurrentSession, getRequestClientMeta, revokeAllUserSessions, revokeCurrentSession } from "@/lib/auth";
import { verifyCsrfProtection } from "@/lib/csrf";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const auth = await getCurrentSession();
    const meta = await getRequestClientMeta();
    const { searchParams } = new URL(request.url);
    const allDevices = searchParams.get("all") === "true";

    if (auth && allDevices) {
      await revokeAllUserSessions(auth.user.id);
    }
    await revokeCurrentSession();

    if (auth) {
      await logAudit({
        actorId: auth.user.id,
        entityType: "User",
        entityId: auth.user.id,
        action: allDevices ? "LOGOUT_ALL" : "LOGOUT",
        summary: `${auth.user.name} signed out${allDevices ? " from all active sessions" : ""}`,
        ipAddress: meta.ipAddress,
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to sign out." }, { status: 500 });
  }
}
