import { beforeEach, describe, expect, it, vi } from "vitest";
import * as envModule from "./env";
import * as supabaseModule from "./supabase";
import { checkRateLimitGlobal, enforceRateLimitGlobal, getClientIp } from "./rate-limit";

describe("global rate limiter", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts client IP preferring Vercel and real-ip headers", () => {
    const req1 = new Request("http://localhost", {
      headers: {
        "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
        "x-forwarded-for": "198.51.100.2",
      },
    });
    expect(getClientIp(req1)).toBe("203.0.113.10");

    const req2 = new Request("http://localhost", {
      headers: { "x-real-ip": "198.51.100.5" },
    });
    expect(getClientIp(req2)).toBe("198.51.100.5");
  });

  it("uses Supabase RPC when configured and enforces shared limit", async () => {
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: true,
    });

    let calls = 0;
    const mockClient = {
      rpc: vi.fn(async () => {
        calls += 1;
        if (calls <= 2) {
          return {
            data: [{ allowed: true, remaining: 2 - calls, reset_at: "2026-12-04T09:00:00.000Z" }],
            error: null,
          };
        }
        return {
          data: [{ allowed: false, remaining: 0, reset_at: "2026-12-04T09:00:00.000Z" }],
          error: null,
        };
      }),
    } as unknown as ReturnType<typeof supabaseModule.getSupabaseAdminClient>;

    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(mockClient);

    const r1 = await checkRateLimitGlobal("shared:test:1", 2, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r1.backend).toBe("supabase");

    const r2 = await enforceRateLimitGlobal("shared:test:1", 2, 60_000, "requests");
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);

    await expect(
      enforceRateLimitGlobal("shared:test:1", 2, 60_000, "requests")
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
      status: 429,
    });
  });

  it("gracefully falls back to in-memory limiter if Supabase RPC errors or throws", async () => {
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: true,
    });

    const failingClient = {
      rpc: vi.fn(async () => ({
        data: null,
        error: { code: "42883", message: "function consume_rate_limit does not exist" },
      })),
    } as unknown as ReturnType<typeof supabaseModule.getSupabaseAdminClient>;

    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(failingClient);

    const key = `fallback:${Date.now()}`;
    const r1 = await checkRateLimitGlobal(key, 1, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r1.backend).toBe("memory");

    const r2 = await checkRateLimitGlobal(key, 1, 60_000);
    expect(r2.allowed).toBe(false);
    expect(r2.backend).toBe("memory");
  });
});
