import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { listInboxMessages, setInboxMessageHandled } from "@/lib/inbox";

const INBOX_ROLES = ["super_admin", "platform_admin"] as const;

const UpdateSchema = z.object({
  id: z.string().uuid(),
  handled: z.boolean(),
});

/** Bug reports, ideas, organizer access requests and contact messages, open ones first. */
export async function GET() {
  try {
    await requireAdminRole([...INBOX_ROLES]);
    const listing = await listInboxMessages({ limit: 300 });
    return NextResponse.json(listing, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Marks a message handled or reopens it. */
export async function PATCH(req: Request) {
  try {
    const admin = await requireAdminRole([...INBOX_ROLES]);
    const body = UpdateSchema.parse(await req.json().catch(() => null));
    const found = await setInboxMessageHandled({
      id: body.id,
      handled: body.handled,
      actorId: admin.id,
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
