import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { readJsonWithLimit } from "@/lib/validators";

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
    const jsonBody = await readJsonWithLimit<{
      key?: string;
      title?: string;
      content?: Record<string, unknown>;
    }>(request, 65536);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const { key, title, content } = jsonBody.data;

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

    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/quality-assurance");
    revalidatePath("/contact");

    return NextResponse.json({ section: updated });
  } catch (error) {
    logger.error("update_cms_content_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to update website content." }, { status: 500 });
  }
}
