import { NextResponse } from "next/server";
import { searchDeveloperProfiles } from "@/lib/data-adapter";
import type { SearchableProfile } from "@/lib/profile-search";

/**
 * Results are the same for every visitor, so they are cached twice: at the CDN (repeat
 * queries never reach a function) and in this instance's memory (a burst of identical
 * queries costs one database call). Both windows are short, so a profile that turns
 * private drops out of search within about a minute.
 */
const CACHE_TTL_MS = 20_000;
const CACHE_MAX_ENTRIES = 500;
const CACHE_HEADER = "public, max-age=10, s-maxage=20, stale-while-revalidate=40";

const cache = new Map<string, { expires: number; profiles: Promise<SearchableProfile[]> }>();

function cachedSearch(q: string, limit: number): Promise<SearchableProfile[]> {
  const key = `${limit}:${q.trim().toLowerCase()}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expires > now) return hit.profiles;

  const profiles = searchDeveloperProfiles(q, limit);
  // Map keeps insertion order, so the first key is the oldest entry.
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(key, { expires: now + CACHE_TTL_MS, profiles });
  profiles.catch(() => cache.delete(key));
  return profiles;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").slice(0, 100);
  const limitRaw = Number(searchParams.get("limit") ?? "10");
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(1, Math.trunc(limitRaw)), 25) : 10;

  const profiles = await cachedSearch(q, limit);
  return NextResponse.json(
    { query: q, total: profiles.length, profiles },
    { headers: { "Cache-Control": CACHE_HEADER } }
  );
}
