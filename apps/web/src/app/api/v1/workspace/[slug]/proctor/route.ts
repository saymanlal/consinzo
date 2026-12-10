import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { findActiveContestProctoring } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await getSessionUser();
    const proctoring = await findActiveContestProctoring(session?.id ?? null, slug);
    return NextResponse.json(proctoring, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
