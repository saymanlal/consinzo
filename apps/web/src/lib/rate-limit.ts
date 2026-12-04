import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "./env";
import { getSupabaseAdminClient } from "./supabase";

/**
 * Fixed-window rate limiter with shared Supabase PostgreSQL RPC support for
 * serverless deployments and automatic in-memory fallback for local development
 * or transient rate-limit storage outages.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  backend?: "supabase" | "memory";
}

export function getClientIp(req: Request): string {
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) return vercelIp.split(",")[0]?.trim() || "local";
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt, backend: "memory" };
  }
  bucket.count += 1;
  return {
    allowed: true,
    remaining: limit - bucket.count,
    resetAt: bucket.resetAt,
    backend: "memory",
  };
}

export async function checkRateLimitGlobal(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc("consume_rate_limit", {
        p_key: key,
        p_limit: limit,
        p_window_ms: windowMs,
      });

      const row = Array.isArray(data) ? data[0] : data;
      if (!error && row && typeof row.allowed === "boolean") {
        return {
          allowed: row.allowed,
          remaining: Number(row.remaining ?? 0),
          resetAt: new Date(String(row.reset_at)).getTime(),
          backend: "supabase",
        };
      }

      if (error) {
        console.warn(
          JSON.stringify({
            timestamp: new Date().toISOString(),
            service: "consinzo-web",
            level: "warn",
            event: "rate_limit_storage_degraded",
            errorCode: error.code,
          })
        );
      }
    } catch {
      console.warn(
        JSON.stringify({
          timestamp: new Date().toISOString(),
          service: "consinzo-web",
          level: "warn",
          event: "rate_limit_storage_exception",
        })
      );
    }
  }

  return checkRateLimit(key, limit, windowMs);
}

function throwIfRateLimited(result: RateLimitResult, what: string): RateLimitResult {
  if (!result.allowed) {
    const minutes = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 60_000));
    throw new ConsinzoError(
      "RATE_LIMITED",
      `Too many ${what}. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      429,
      { retryAfterSeconds: Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000)) }
    );
  }
  return result;
}

export function enforceRateLimit(key: string, limit: number, windowMs: number, what: string) {
  return throwIfRateLimited(checkRateLimit(key, limit, windowMs), what);
}

export async function enforceRateLimitGlobal(
  key: string,
  limit: number,
  windowMs: number,
  what: string
): Promise<RateLimitResult> {
  const result = await checkRateLimitGlobal(key, limit, windowMs);
  return throwIfRateLimited(result, what);
}
