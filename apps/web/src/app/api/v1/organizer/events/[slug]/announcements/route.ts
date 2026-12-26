import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { createAnnouncement } from "@/lib/organizer/events";
import { AnnouncementSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const input = AnnouncementSchema.parse(await req.json());
    const announcement = await createAnnouncement(actor, slug, input);
    return NextResponse.json({ announcement }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
