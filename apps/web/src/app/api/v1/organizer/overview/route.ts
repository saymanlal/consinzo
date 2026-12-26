import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { getOrganizerOverview } from "@/lib/organizer/events";
import { PRIVATE_NO_STORE, requireOrganizer } from "@/lib/organizer/session";

export async function GET() {
  try {
    const { user } = await requireOrganizer();
    return NextResponse.json(await getOrganizerOverview(user), { headers: PRIVATE_NO_STORE });
  } catch (err) {
    return handleApiError(err);
  }
}
