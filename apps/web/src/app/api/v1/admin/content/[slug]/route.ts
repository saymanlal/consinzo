import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAdminContentRevisions,
  publishOrRollbackContent,
  type ContentEntityType,
} from "@/lib/admin/content";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const ActionSchema = z.object({
  entityType: z.enum(["challenge", "mission", "course"]),
  version: z.number().int().min(1),
  mode: z.enum(["publish", "rollback"]),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdminPermission(req, "content:read");
    const { slug } = await context.params;
    const url = new URL(req.url);
    const entityType = (url.searchParams.get("entityType") ?? "challenge") as ContentEntityType;
    const revisions = await getAdminContentRevisions(entityType, slug);
    return NextResponse.json(
      { slug, entityType, revisions },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await requireAdminPermission(req, "content:publish");
    const body = ActionSchema.parse(await req.json().catch(() => null));
    const ctx = await requireAdminPermission(
      req,
      body.mode === "publish" ? "content:publish" : "content:rollback"
    );
    const result = await publishOrRollbackContent({
      actorId: ctx.user.id,
      entityType: body.entityType,
      slug,
      version: body.version,
      mode: body.mode,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
