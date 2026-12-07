import { NextResponse } from "next/server";
import { getUserCourseSummaries } from "@/lib/academy-progress";
import { getSessionUser } from "@/lib/auth";

/** The signed-in developer's standing in every course, with certificate numbers for finished ones. */
export async function GET() {
  const session = await getSessionUser().catch(() => null);
  if (!session) {
    return NextResponse.json({ courses: [], username: null }, { status: 200 });
  }
  const courses = await getUserCourseSummaries(session.id);
  return NextResponse.json(
    { username: session.username, courses },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
