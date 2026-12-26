import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { createAnnouncement, deleteEvent, updateEvent } from "@/lib/organizer/events";
import { UpdateEventSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

type Context = { params: Promise<{ slug: string }> };

export async function PATCH(req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const { announcement, ...patch } = UpdateEventSchema.parse(await req.json());
    const contest = await updateEvent(actor, slug, patch);
    if (announcement) await createAnnouncement(actor, slug, announcement);
    return NextResponse.json({ contest });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    await deleteEvent(actor, slug);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
