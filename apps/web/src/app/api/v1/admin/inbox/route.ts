import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import { updateInboxTriage } from "@/lib/admin/support";
import { handleApiError } from "@/lib/http";
import { listInboxMessages } from "@/lib/inbox";

const UpdateSchema = z.object({
  id: z.string().uuid(),
  handled: z.boolean().optional(),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  assigneeId: z.string().nullable().optional(),
  internalNotes: z.string().max(2000).optional(),
});

/** Bug reports, ideas, organizer access requests and contact messages, open ones first. */
export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "inbox:read");
    const listing = await listInboxMessages({ limit: 300 });
    return NextResponse.json(listing, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Marks a message handled/reopened or updates triage status, assignee, and notes. */
export async function PATCH(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "inbox:manage");
    const body = UpdateSchema.parse(await req.json().catch(() => null));
    const found = await updateInboxTriage({
      id: body.id,
      handled: body.handled,
      status: body.status,
      assigneeId: body.assigneeId,
      internalNotes: body.internalNotes,
      actorId: ctx.user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    if (!found) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Message not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
