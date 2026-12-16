import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const guard = await requireApiAuth(["content:read"]);
  if (!guard.ok) return guard.response;

  const sections = await prisma.siteContent.findMany({
    include: { updatedBy: { select: { name: true, email: true } } },
    orderBy: { key: "asc" },
  });

  return NextResponse.json({ sections });
}

export async function PUT(request: Request) {
  const guard = await requireApiAuth(["content:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { key, title, content } = body as {
      key?: string;
      title?: string;
      content?: Record<string, unknown>;
    };

    if (!key || !title || !content || typeof content !== "object") {
      return NextResponse.json({ error: "key, title, and JSON content object are required." }, { status: 400 });
    }

    const updated = await prisma.siteContent.upsert({
      where: { key },
      update: {
        title,
        content: JSON.stringify(content),
        updatedById: guard.auth.user.id,
      },
      create: {
        key,
        title,
        content: JSON.stringify(content),
        updatedById: guard.auth.user.id,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "SiteContent",
      entityId: key,
      action: "UPDATE",
      summary: `Updated CMS section "${title}" (${key})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ section: updated });
  } catch (error) {
    console.error("Update CMS content error:", error);
    return NextResponse.json({ error: "Unable to update website content." }, { status: 500 });
  }
}
