import { NextResponse } from "next/server";
import { z } from "zod";
import {
  listAdminContent,
  saveContentRevision,
  type ContentEntityType,
} from "@/lib/admin/content";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const SaveSchema = z.object({
  entityType: z.enum(["challenge", "mission", "course"]),
  slug: z.string().regex(/^[a-z0-9-]{3,80}$/),
  title: z.string().trim().min(2).max(160),
  ecosystem: z.string().max(60).optional(),
  difficulty: z.string().max(40).optional(),
  points: z.number().int().min(0).max(10000).optional(),
  payload: z.record(z.unknown()),
  hiddenPayload: z.record(z.unknown()).optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "content:read");
    const url = new URL(req.url);
    const type = url.searchParams.get("entityType") as ContentEntityType | null;
    const items = await listAdminContent(type ?? undefined);
    return NextResponse.json({ total: items.length, items }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "content:write");
    const body = SaveSchema.parse(await req.json().catch(() => null));
    const saved = await saveContentRevision({
      actorId: ctx.user.id,
      entityType: body.entityType,
      slug: body.slug,
      title: body.title,
      ecosystem: body.ecosystem,
      difficulty: body.difficulty,
      points: body.points,
      payload: body.payload,
      hiddenPayload: body.hiddenPayload,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, revision: saved }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
