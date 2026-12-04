import { NextResponse } from "next/server";
import { searchDeveloperProfiles } from "@/lib/data-adapter";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").slice(0, 100);
  const limitRaw = Number(searchParams.get("limit") ?? "10");
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, limitRaw), 25) : 10;

  const profiles = await searchDeveloperProfiles(q, limit);
  return NextResponse.json({ query: q, total: profiles.length, profiles });
}
