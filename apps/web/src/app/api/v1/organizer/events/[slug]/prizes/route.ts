import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { allotPrizesFromStandings, saveEventPrizes } from "@/lib/organizer/events";
import { PrizesSchema } from "@/lib/organizer/schemas";
import { requireOrganizer } from "@/lib/organizer/session";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { actor } = await requireOrganizer();
    const { slug } = await params;
    const body = PrizesSchema.parse(await req.json());
    if (body.action === "allot") {
      const { event, added } = await allotPrizesFromStandings(actor, slug, body.basis);
      return NextResponse.json({ contest: event, added });
    }
    const contest = await saveEventPrizes(actor, slug, body.prizes);
    return NextResponse.json({ contest });
  } catch (err) {
    return handleApiError(err);
  }
}
