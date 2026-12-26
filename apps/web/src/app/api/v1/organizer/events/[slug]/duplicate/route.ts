import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { duplicateEvent } from "@/lib/organizer/events";
import { DuplicateEventSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const options = DuplicateEventSchema.parse(await req.json().catch(() => ({})));
    const contest = await duplicateEvent(actor, slug, options);
    return NextResponse.json({ contest }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
