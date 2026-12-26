import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { deleteAnnouncement, updateAnnouncement } from "@/lib/organizer/events";
import { AnnouncementSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

type Context = { params: Promise<{ slug: string; id: string }> };

export async function PATCH(req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug, id } = await params;
    const input = AnnouncementSchema.parse(await req.json());
    const announcement = await updateAnnouncement(actor, slug, id, input);
    return NextResponse.json({ announcement });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: Context) {
  try {
    const { actor } = await requireOrganizer();
    const { slug, id } = await params;
    await deleteAnnouncement(actor, slug, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
