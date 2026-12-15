import { NextResponse } from "next/server";
import { getCurrentSession, getRequestClientMeta, revokeCurrentSession } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST() {
  try {
    const auth = await getCurrentSession();
    const meta = await getRequestClientMeta();
    await revokeCurrentSession();
    if (auth) {
      await logAudit({
        actorId: auth.user.id,
        entityType: "User",
        entityId: auth.user.id,
        action: "LOGOUT",
        summary: `${auth.user.name} signed out`,
        ipAddress: meta.ipAddress,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ error: "Unable to sign out." }, { status: 500 });
  }
}
