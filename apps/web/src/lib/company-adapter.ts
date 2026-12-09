import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "./env";
import { getSupabaseAdminClient } from "./supabase";
import {
  readDb,
  writeDb,
  type StoredCommercialInquiry,
  type StoredEcosystemPartnership,
  type StoredFundingOpportunity,
  type StoredSalesProspect,
  type StoredSubscriptionPlan,
} from "./store";

export const CRITICAL_DATABASE_TABLES = [
  "profiles",
  "contests",
  "contest_announcements",
  "organizations",
  "organization_members",
  "subscription_plans",
  "organization_subscriptions",
  "commercial_inquiries",
  "funding_opportunities",
  "ecosystem_partnerships",
  "sales_prospects",
  "rate_limit_buckets",
  "profile_follows",
  "profile_reactions",
  // Submissions and the team inbox: a missing table here breaks a user-facing form.
  "ecosystems",
  "challenges",
  "submissions",
  "contact_messages",
] as const;

export interface DatabaseHealthReport {
  mode: "supabase" | "local";
  status: "ok" | "degraded";
  tablesChecked: number;
  tablesOk: number;
  missingOrUnavailable: string[];
  rateLimitRpcOk?: boolean;
  /** Columns or rows a recent migration adds that this database does not have yet. */
  pendingSchema?: string[];
}

function logDbEvent(
  level: "warn" | "error",
  event: string,
  meta: {
    table?: string;
    operation?: string;
    errorCode?: string;
    reason?: string;
  }
) {
  const payload = JSON.stringify({
    timestamp: new Date().toISOString(),
    service: "consinzo-web",
    level,
    event,
    ...meta,
  });
  if (level === "error") {
    console.error(payload);
  } else {
    console.warn(payload);
  }
}

function resolvePersistenceBackend():
  | { mode: "supabase"; supabase: SupabaseClient }
  | { mode: "local" } {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    return { mode: "supabase", supabase };
  }

  const isProdRuntime =
    process.env.NODE_ENV === "production" && process.env.CONSINZO_ALLOW_LOCAL_DB !== "true";
  if (isProdRuntime) {
    logDbEvent("error", "db_unavailable", {
      operation: "resolvePersistenceBackend",
      reason: "supabase_not_configured_in_production",
    });
    throw new ConsinzoError(
      "DATABASE_UNAVAILABLE",
      "Persistent database storage is unavailable in production.",
      503
    );
  }

  return { mode: "local" };
}

function mapInquiryRow(row: Record<string, unknown>): StoredCommercialInquiry {
  return {
    id: String(row.id),
    inquiryType: row.inquiry_type as StoredCommercialInquiry["inquiryType"],
    organizationName: String(row.organization_name),
    contactName: String(row.contact_name),
    email: String(row.email),
    roleTitle: row.role_title ? String(row.role_title) : undefined,
    ecosystemFocus: row.ecosystem_focus ? String(row.ecosystem_focus) : undefined,
    teamSize: row.team_size ? String(row.team_size) : undefined,
    message: String(row.message),
    status: row.status as StoredCommercialInquiry["status"],
    createdAt: String(row.created_at),
  };
}

function mapFundingRow(row: Record<string, unknown>): StoredFundingOpportunity {
  return {
    id: String(row.id),
    name: String(row.name),
    organization: String(row.organization),
    officialUrl: String(row.official_url),
    category: row.category as StoredFundingOpportunity["category"],
    amountRange: String(row.amount_range ?? "Verify on official portal"),
    currency: String(row.currency ?? "USD"),
    geographicEligibility: String(row.geographic_eligibility),
    entityRequirements: String(row.entity_requirements),
    deadline: row.deadline ? String(row.deadline) : undefined,
    status: row.status as StoredFundingOpportunity["status"],
    dilutionStatus: row.dilution_status as StoredFundingOpportunity["dilutionStatus"],
    notes: row.notes ? String(row.notes) : undefined,
    lastVerifiedAt: String(row.last_verified_at),
    createdAt: String(row.created_at),
  };
}

function mapProspectRow(row: Record<string, unknown>): StoredSalesProspect {
  return {
    id: String(row.id),
    organizationName: String(row.organization_name),
    category: row.category as StoredSalesProspect["category"],
    ecosystem: row.ecosystem ? String(row.ecosystem) : undefined,
    decisionMaker: row.decision_maker ? String(row.decision_maker) : undefined,
    contactChannel: row.contact_channel ? String(row.contact_channel) : undefined,
    stage: row.stage as StoredSalesProspect["stage"],
    estimatedValueUsd:
      row.estimated_value_usd === null || row.estimated_value_usd === undefined
        ? undefined
        : Number(row.estimated_value_usd),
    followUpDate: row.follow_up_date ? String(row.follow_up_date) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at),
  };
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthReport> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (!env.isSupabaseConfigured || !supabase) {
    const isProdRuntime =
      process.env.NODE_ENV === "production" && process.env.CONSINZO_ALLOW_LOCAL_DB !== "true";
    return {
      mode: "local",
      status: isProdRuntime ? "degraded" : "ok",
      tablesChecked: 0,
      tablesOk: 0,
      missingOrUnavailable: [],
    };
  }

  const results = await Promise.all(
    CRITICAL_DATABASE_TABLES.map(async (table) => {
      try {
        const { error } = await supabase.from(table).select("*", { count: "exact", head: true });
        if (error) {
          logDbEvent("warn", "db_health_table_failed", {
            table,
            operation: "head",
            errorCode: error.code,
          });
          return { table, ok: false };
        }
        return { table, ok: true };
      } catch {
        logDbEvent("warn", "db_health_table_exception", {
          table,
          operation: "head",
        });
        return { table, ok: false };
      }
    })
  );

  const missingOrUnavailable = results.filter((r) => !r.ok).map((r) => r.table);
  const tablesOk = results.length - missingOrUnavailable.length;

  let rateLimitRpcOk = false;
  try {
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_key: "__health__",
      p_limit: 0,
      p_window_ms: 1000,
    });
    const row = Array.isArray(data) ? data[0] : data;
    if (!error && row && typeof row.allowed === "boolean") {
      rateLimitRpcOk = true;
    } else {
      logDbEvent("warn", "db_health_rpc_failed", {
        operation: "consume_rate_limit",
        errorCode: error?.code ?? "unexpected_response",
      });
    }
  } catch {
    logDbEvent("warn", "db_health_rpc_exception", {
      operation: "consume_rate_limit",
    });
  }

  // Things a migration adds to an existing table: a table check alone cannot see them.
  const probe = async (
    label: string,
    run: () => PromiseLike<{ error: unknown; count?: number | null }>,
    minCount = 0
  ): Promise<string | null> => {
    try {
      const { error, count } = await run();
      return error || (minCount > 0 && (count ?? 0) < minCount) ? label : null;
    } catch {
      return label;
    }
  };
  const schemaProbes = await Promise.all([
    probe("contact_messages report fields (migration 0015)", () =>
      supabase
        .from("contact_messages")
        .select("rating, page, user_id, handled_at", { head: true, count: "exact" })
    ),
    probe("profiles sign-in identity columns (migration 0015)", () =>
      supabase.from("profiles").select("wallet_address, phone", { head: true, count: "exact" })
    ),
    probe(
      "ecosystems bnb, base, arbitrum and tron (migration 0015)",
      () =>
        supabase
          .from("ecosystems")
          .select("id", { head: true, count: "exact" })
          .in("id", ["bnb", "base", "arbitrum", "tron"]),
      4
    ),
  ]);
  const pendingSchema = schemaProbes.filter((p): p is string => p !== null);
  for (const item of pendingSchema) {
    logDbEvent("warn", "db_health_schema_pending", { reason: item });
  }

  return {
    mode: "supabase",
    status:
      missingOrUnavailable.length === 0 && rateLimitRpcOk && pendingSchema.length === 0
        ? "ok"
        : "degraded",
    tablesChecked: results.length,
    tablesOk,
    missingOrUnavailable,
    rateLimitRpcOk,
    pendingSchema,
  };
}

export async function listSubscriptionPlans(): Promise<StoredSubscriptionPlan[]> {
  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data, error } = await backend.supabase
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) {
      logDbEvent("error", "db_read_failed", {
        table: "subscription_plans",
        operation: "select",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to load subscription plans from persistent storage.",
        503
      );
    }

    return data.map((row) => ({
      slug: String(row.slug),
      name: String(row.name),
      tier: row.tier as StoredSubscriptionPlan["tier"],
      tagline: String(row.tagline),
      monthlyPriceUsd: row.monthly_price_usd === null ? null : Number(row.monthly_price_usd),
      annualPriceUsd: row.annual_price_usd === null ? null : Number(row.annual_price_usd),
      billingMode: row.billing_mode as StoredSubscriptionPlan["billingMode"],
      entitlements: Array.isArray(row.entitlements) ? row.entitlements.map(String) : [],
      isActive: Boolean(row.is_active),
      sortOrder: Number(row.sort_order ?? 0),
    }));
  }

  return readDb()
    .subscriptionPlans.filter((p) => p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function createCommercialInquiry(input: {
  inquiryType: StoredCommercialInquiry["inquiryType"];
  organizationName: string;
  contactName: string;
  email: string;
  roleTitle?: string;
  ecosystemFocus?: string;
  teamSize?: string;
  message: string;
}): Promise<StoredCommercialInquiry & { deduplicated?: boolean }> {
  const dedupWindowIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const normalizedEmail = input.email.trim().toLowerCase();
  const created: StoredCommercialInquiry = {
    id: crypto.randomUUID(),
    inquiryType: input.inquiryType,
    organizationName: input.organizationName,
    contactName: input.contactName,
    email: normalizedEmail,
    roleTitle: input.roleTitle,
    ecosystemFocus: input.ecosystemFocus,
    teamSize: input.teamSize,
    message: input.message,
    status: "new",
    createdAt: new Date().toISOString(),
  };

  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data: existing, error: dedupError } = await backend.supabase
      .from("commercial_inquiries")
      .select("*")
      .eq("inquiry_type", created.inquiryType)
      .eq("email", created.email)
      .eq("organization_name", created.organizationName)
      .eq("message", created.message)
      .gte("created_at", dedupWindowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dedupError) {
      logDbEvent("error", "db_dedup_check_failed", {
        table: "commercial_inquiries",
        operation: "select",
        errorCode: dedupError.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to verify inquiry submission state.",
        503
      );
    }

    if (existing) {
      return {
        ...mapInquiryRow(existing as Record<string, unknown>),
        deduplicated: true,
      };
    }

    const { data, error } = await backend.supabase
      .from("commercial_inquiries")
      .insert({
        id: created.id,
        inquiry_type: created.inquiryType,
        organization_name: created.organizationName,
        contact_name: created.contactName,
        email: created.email,
        role_title: created.roleTitle ?? null,
        ecosystem_focus: created.ecosystemFocus ?? null,
        team_size: created.teamSize ?? null,
        message: created.message,
        status: created.status,
      })
      .select("*")
      .single();

    if (error || !data) {
      logDbEvent("error", "db_write_failed", {
        table: "commercial_inquiries",
        operation: "insert",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to persist commercial inquiry. Please try again.",
        503
      );
    }

    return mapInquiryRow(data as Record<string, unknown>);
  }

  const db = readDb();
  const duplicate = db.commercialInquiries.find(
    (item) =>
      item.inquiryType === created.inquiryType &&
      item.email === created.email &&
      item.organizationName === created.organizationName &&
      item.message === created.message &&
      item.createdAt >= dedupWindowIso
  );
  if (duplicate) {
    return { ...duplicate, deduplicated: true };
  }

  db.commercialInquiries.unshift(created);
  writeDb(db);
  return created;
}

export async function listCommercialInquiries(): Promise<StoredCommercialInquiry[]> {
  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data, error } = await backend.supabase
      .from("commercial_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error || !data) {
      logDbEvent("error", "db_read_failed", {
        table: "commercial_inquiries",
        operation: "select",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to load commercial inquiries from persistent storage.",
        503
      );
    }

    return data.map((row) => mapInquiryRow(row as Record<string, unknown>));
  }

  return readDb().commercialInquiries;
}

export async function listFundingOpportunities(): Promise<StoredFundingOpportunity[]> {
  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data, error } = await backend.supabase
      .from("funding_opportunities")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      logDbEvent("error", "db_read_failed", {
        table: "funding_opportunities",
        operation: "select",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to load funding opportunities from persistent storage.",
        503
      );
    }

    return data.map((row) => mapFundingRow(row as Record<string, unknown>));
  }

  return readDb().fundingOpportunities;
}

export async function createFundingOpportunity(
  input: Omit<StoredFundingOpportunity, "id" | "createdAt">
): Promise<StoredFundingOpportunity & { deduplicated?: boolean }> {
  const dedupWindowIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const created: StoredFundingOpportunity = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data: existing, error: dedupError } = await backend.supabase
      .from("funding_opportunities")
      .select("*")
      .eq("name", created.name)
      .eq("organization", created.organization)
      .eq("official_url", created.officialUrl)
      .gte("created_at", dedupWindowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dedupError) {
      logDbEvent("error", "db_dedup_check_failed", {
        table: "funding_opportunities",
        operation: "select",
        errorCode: dedupError.code,
      });
      throw new ConsinzoError("DATABASE_ERROR", "Unable to verify funding record state.", 503);
    }

    if (existing) {
      return {
        ...mapFundingRow(existing as Record<string, unknown>),
        deduplicated: true,
      };
    }

    const { data, error } = await backend.supabase
      .from("funding_opportunities")
      .insert({
        id: created.id,
        name: created.name,
        organization: created.organization,
        official_url: created.officialUrl,
        category: created.category,
        amount_range: created.amountRange,
        currency: created.currency,
        geographic_eligibility: created.geographicEligibility,
        entity_requirements: created.entityRequirements,
        deadline: created.deadline ?? null,
        status: created.status,
        dilution_status: created.dilutionStatus,
        notes: created.notes ?? null,
        last_verified_at: created.lastVerifiedAt,
      })
      .select("*")
      .single();

    if (error || !data) {
      logDbEvent("error", "db_write_failed", {
        table: "funding_opportunities",
        operation: "insert",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to persist funding opportunity.",
        503
      );
    }

    return mapFundingRow(data as Record<string, unknown>);
  }

  const db = readDb();
  const duplicate = db.fundingOpportunities.find(
    (item) =>
      item.name === created.name &&
      item.organization === created.organization &&
      item.officialUrl === created.officialUrl &&
      item.createdAt >= dedupWindowIso
  );
  if (duplicate) {
    return { ...duplicate, deduplicated: true };
  }

  db.fundingOpportunities.unshift(created);
  writeDb(db);
  return created;
}

export async function listSalesProspects(): Promise<StoredSalesProspect[]> {
  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data, error } = await backend.supabase
      .from("sales_prospects")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      logDbEvent("error", "db_read_failed", {
        table: "sales_prospects",
        operation: "select",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to load sales prospects from persistent storage.",
        503
      );
    }

    return data.map((row) => mapProspectRow(row as Record<string, unknown>));
  }

  return readDb().salesProspects;
}

export async function createSalesProspect(
  input: Omit<StoredSalesProspect, "id" | "createdAt">
): Promise<StoredSalesProspect & { deduplicated?: boolean }> {
  const dedupWindowIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const created: StoredSalesProspect = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data: existing, error: dedupError } = await backend.supabase
      .from("sales_prospects")
      .select("*")
      .eq("organization_name", created.organizationName)
      .eq("category", created.category)
      .eq("stage", created.stage)
      .gte("created_at", dedupWindowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dedupError) {
      logDbEvent("error", "db_dedup_check_failed", {
        table: "sales_prospects",
        operation: "select",
        errorCode: dedupError.code,
      });
      throw new ConsinzoError("DATABASE_ERROR", "Unable to verify sales prospect state.", 503);
    }

    if (existing) {
      return {
        ...mapProspectRow(existing as Record<string, unknown>),
        deduplicated: true,
      };
    }

    const { data, error } = await backend.supabase
      .from("sales_prospects")
      .insert({
        id: created.id,
        organization_name: created.organizationName,
        category: created.category,
        ecosystem: created.ecosystem ?? null,
        decision_maker: created.decisionMaker ?? null,
        contact_channel: created.contactChannel ?? null,
        stage: created.stage,
        estimated_value_usd: created.estimatedValueUsd ?? null,
        follow_up_date: created.followUpDate ?? null,
        notes: created.notes ?? null,
      })
      .select("*")
      .single();

    if (error || !data) {
      logDbEvent("error", "db_write_failed", {
        table: "sales_prospects",
        operation: "insert",
        errorCode: error?.code,
      });
      throw new ConsinzoError("DATABASE_ERROR", "Unable to persist sales prospect.", 503);
    }

    return mapProspectRow(data as Record<string, unknown>);
  }

  const db = readDb();
  const duplicate = db.salesProspects.find(
    (item) =>
      item.organizationName === created.organizationName &&
      item.category === created.category &&
      item.stage === created.stage &&
      item.createdAt >= dedupWindowIso
  );
  if (duplicate) {
    return { ...duplicate, deduplicated: true };
  }

  db.salesProspects.unshift(created);
  writeDb(db);
  return created;
}

export async function listEcosystemPartnerships(): Promise<StoredEcosystemPartnership[]> {
  const backend = resolvePersistenceBackend();
  if (backend.mode === "supabase") {
    const { data, error } = await backend.supabase
      .from("ecosystem_partnerships")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      logDbEvent("error", "db_read_failed", {
        table: "ecosystem_partnerships",
        operation: "select",
        errorCode: error?.code,
      });
      throw new ConsinzoError(
        "DATABASE_ERROR",
        "Unable to load ecosystem partnerships from persistent storage.",
        503
      );
    }

    return data.map((row) => ({
      id: String(row.id),
      ecosystemId: String(row.ecosystem_id),
      organizationName: String(row.organization_name),
      contactName: row.contact_name ? String(row.contact_name) : undefined,
      contactChannel: row.contact_channel ? String(row.contact_channel) : undefined,
      proposalSummary: String(row.proposal_summary),
      status: row.status as StoredEcosystemPartnership["status"],
      deliverables: Array.isArray(row.deliverables) ? row.deliverables.map(String) : [],
      renewalDate: row.renewal_date ? String(row.renewal_date) : undefined,
      createdAt: String(row.created_at),
    }));
  }

  return readDb().ecosystemPartnerships;
}
