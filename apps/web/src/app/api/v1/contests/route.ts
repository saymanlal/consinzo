import { NextResponse } from "next/server";
import { listContestsWithCounts } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";
import { toPublicContest } from "@/lib/organizer/contest-row";
import { createEvent } from "@/lib/organizer/events";
import { CreateEventSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

/** The public list: published events only, without entrant ids or organiser-only notes. */
export async function GET() {
  try {
    const contests = (await listContestsWithCounts())
      .filter((c) => {
        const status = c.status ?? "published";
        return status === "published" || status === "paused" || status === "cancelled";
      })
      .map(toPublicContest);
    return NextResponse.json({ contests });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { actor } = await requireOrganizer();
    const body = CreateEventSchema.parse(await req.json());
    const contest = await createEvent(actor, body);
    return NextResponse.json({ contest }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
