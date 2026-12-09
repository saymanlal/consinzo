import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as envModule from "./env";
import * as supabaseModule from "./supabase";
import {
  CRITICAL_DATABASE_TABLES,
  checkDatabaseHealth,
  createCommercialInquiry,
  createFundingOpportunity,
  createSalesProspect,
  listCommercialInquiries,
  listSubscriptionPlans,
} from "./company-adapter";

function makeMockSupabase(handlers: {
  onFrom: (table: string) => Record<string, unknown>;
  onRpc?: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
}) {
  return {
    from: (table: string) => handlers.onFrom(table),
    rpc: (fn: string, args: Record<string, unknown>) =>
      handlers.onRpc
        ? handlers.onRpc(fn, args)
        : Promise.resolve({
            data: [{ allowed: false, remaining: 0, reset_at: new Date().toISOString() }],
            error: null,
          }),
  } as unknown as ReturnType<typeof supabaseModule.getSupabaseAdminClient>;
}

describe("company-adapter persistence & health", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses ephemeral JSON fallback in production when Supabase is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CONSINZO_ALLOW_LOCAL_DB", "");

    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: false,
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(null);

    await expect(listSubscriptionPlans()).rejects.toMatchObject({
      code: "DATABASE_UNAVAILABLE",
      status: 503,
    });

    await expect(
      createCommercialInquiry({
        inquiryType: "enterprise",
        organizationName: "Acme Protocol",
        contactName: "Alice",
        email: "alice@acme.invalid",
        message: "Testing production persistence enforcement.",
      })
    ).rejects.toMatchObject({
      code: "DATABASE_UNAVAILABLE",
      status: 503,
    });
  });

  it("throws explicit DATABASE_ERROR on Supabase read/write failure without falling back to local JSON", async () => {
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: true,
    });

    const mockClient = makeMockSupabase({
      onFrom: (table) => {
        if (table === "subscription_plans") {
          return {
            select: () => ({
              eq: () => ({
                order: async () => ({
                  data: null,
                  error: { code: "42P01", message: 'relation "subscription_plans" does not exist' },
                }),
              }),
            }),
          };
        }
        if (table === "commercial_inquiries") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  eq: () => ({
                    eq: () => ({
                      gte: () => ({
                        order: () => ({
                          limit: () => ({
                            maybeSingle: async () => ({ data: null, error: null }),
                          }),
                        }),
                      }),
                    }),
                  }),
                }),
              }),
              order: () => ({
                limit: async () => ({
                  data: null,
                  error: { code: "PGRST301", message: "connection failure" },
                }),
              }),
            }),
            insert: () => ({
              select: () => ({
                single: async () => ({
                  data: null,
                  error: { code: "23505", message: "write failed" },
                }),
              }),
            }),
          };
        }
        return {};
      },
    });

    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(mockClient);

    await expect(listSubscriptionPlans()).rejects.toMatchObject({
      code: "DATABASE_ERROR",
      status: 503,
    });

    await expect(listCommercialInquiries()).rejects.toMatchObject({
      code: "DATABASE_ERROR",
      status: 503,
    });

    await expect(
      createCommercialInquiry({
        inquiryType: "enterprise",
        organizationName: "Acme Protocol",
        contactName: "Alice",
        email: "alice@acme.invalid",
        message: "Testing failed write handling.",
      })
    ).rejects.toMatchObject({
      code: "DATABASE_ERROR",
      status: 503,
    });
  });

  it("recovers when Supabase becomes healthy and deduplicates retried commercial inquiries", async () => {
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: true,
    });

    let insertedRow: Record<string, unknown> | null = null;
    const mockClient = makeMockSupabase({
      onFrom: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  gte: () => ({
                    order: () => ({
                      limit: () => ({
                        maybeSingle: async () => ({ data: insertedRow, error: null }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }),
        }),
        insert: (row: Record<string, unknown>) => ({
          select: () => ({
            single: async () => {
              insertedRow = { ...row, created_at: "2026-12-04T08:00:00.000Z" };
              return { data: insertedRow, error: null };
            },
          }),
        }),
      }),
    });

    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(mockClient);

    const first = await createCommercialInquiry({
      inquiryType: "demo",
      organizationName: "Retry Test Org",
      contactName: "Bob",
      email: "bob@retry.invalid",
      message: "Requesting a live platform demo for our engineering team.",
    });
    expect(first.deduplicated).toBeUndefined();

    const second = await createCommercialInquiry({
      inquiryType: "demo",
      organizationName: "Retry Test Org",
      contactName: "Bob",
      email: "bob@retry.invalid",
      message: "Requesting a live platform demo for our engineering team.",
    });
    expect(second.id).toBe(first.id);
    expect(second.deduplicated).toBe(true);
  });

  it("reports degraded database health when any critical table is unavailable and ok when all pass", async () => {
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: true,
    });

    // A select result that can be awaited directly or narrowed with .in(), like the real builder.
    const selectResult = (result: { error: unknown }, evmChains = 4) =>
      Object.assign(Promise.resolve(result), {
        in: async () => ({ ...result, count: evmChains }),
      });

    const degradedClient = makeMockSupabase({
      onFrom: (table) => ({
        select: () =>
          selectResult(
            table === "commercial_inquiries"
              ? { error: { code: "42P01", message: "missing" } }
              : { error: null }
          ),
      }),
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(degradedClient);

    const degraded = await checkDatabaseHealth();
    expect(degraded.mode).toBe("supabase");
    expect(degraded.status).toBe("degraded");
    expect(degraded.tablesChecked).toBe(CRITICAL_DATABASE_TABLES.length);
    expect(degraded.tablesOk).toBe(CRITICAL_DATABASE_TABLES.length - 1);
    expect(degraded.missingOrUnavailable).toEqual(["commercial_inquiries"]);

    const healthyClient = makeMockSupabase({
      onFrom: () => ({
        select: () => selectResult({ error: null }),
      }),
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(healthyClient);

    const healthy = await checkDatabaseHealth();
    expect(healthy.status).toBe("ok");
    expect(healthy.tablesOk).toBe(CRITICAL_DATABASE_TABLES.length);
    expect(healthy.missingOrUnavailable).toEqual([]);
    expect(healthy.rateLimitRpcOk).toBe(true);
    expect(healthy.pendingSchema).toEqual([]);

    // A database that has every table but not the latest migration is reported, not hidden.
    const staleClient = makeMockSupabase({
      onFrom: (table) => ({
        select: (columns: string) =>
          selectResult(
            table === "contact_messages" && columns.includes("rating")
              ? { error: { code: "PGRST204", message: "column not found" } }
              : { error: null },
            0
          ),
      }),
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(staleClient);
    const stale = await checkDatabaseHealth();
    expect(stale.status).toBe("degraded");
    expect(stale.missingOrUnavailable).toEqual([]);
    expect(stale.pendingSchema).toHaveLength(2);

    const rpcMissingClient = makeMockSupabase({
      onFrom: () => ({
        select: () => selectResult({ error: null }),
      }),
      onRpc: async () => ({
        data: null,
        error: { code: "42883", message: "function public.consume_rate_limit does not exist" },
      }),
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(rpcMissingClient);

    const rpcMissing = await checkDatabaseHealth();
    expect(rpcMissing.status).toBe("degraded");
    expect(rpcMissing.rateLimitRpcOk).toBe(false);
  });

  it("preserves local-dev fallback and deduplication in non-production mode", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.spyOn(envModule, "getServerEnv").mockReturnValue({
      ...envModule.getServerEnv(),
      isSupabaseConfigured: false,
    });
    vi.spyOn(supabaseModule, "getSupabaseAdminClient").mockReturnValue(null);

    const plans = await listSubscriptionPlans();
    expect(plans.length).toBeGreaterThanOrEqual(5);

    const uniqueSuffix = Date.now().toString();
    const funding1 = await createFundingOpportunity({
      name: `Test Grant ${uniqueSuffix}`,
      organization: "Test Foundation",
      officialUrl: "https://example.org/grant",
      category: "ecosystem_grant",
      amountRange: "$10k-$50k",
      currency: "USD",
      geographicEligibility: "Global",
      entityRequirements: "Open source",
      status: "under_research",
      dilutionStatus: "non_dilutive",
      lastVerifiedAt: "2026-12-04",
    });
    const funding2 = await createFundingOpportunity({
      name: `Test Grant ${uniqueSuffix}`,
      organization: "Test Foundation",
      officialUrl: "https://example.org/grant",
      category: "ecosystem_grant",
      amountRange: "$10k-$50k",
      currency: "USD",
      geographicEligibility: "Global",
      entityRequirements: "Open source",
      status: "under_research",
      dilutionStatus: "non_dilutive",
      lastVerifiedAt: "2026-12-04",
    });
    expect(funding2.id).toBe(funding1.id);
    expect(funding2.deduplicated).toBe(true);

    const prospect1 = await createSalesProspect({
      organizationName: `Prospect Org ${uniqueSuffix}`,
      category: "protocol",
      stage: "discovered",
    });
    const prospect2 = await createSalesProspect({
      organizationName: `Prospect Org ${uniqueSuffix}`,
      category: "protocol",
      stage: "discovered",
    });
    expect(prospect2.id).toBe(prospect1.id);
    expect(prospect2.deduplicated).toBe(true);
  });
});
