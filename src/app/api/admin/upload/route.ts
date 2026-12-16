import { NextResponse } from "next/server";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { saveUploadedProductImage } from "@/lib/upload";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const guard = await requireApiAuth(["products:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
    }

    const saved = await saveUploadedProductImage(file);
    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "ProductImageUpload",
      entityId: saved.filename,
      action: "UPLOAD",
      summary: `Uploaded product image ${saved.filename} (${saved.sizeBytes} bytes)`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
