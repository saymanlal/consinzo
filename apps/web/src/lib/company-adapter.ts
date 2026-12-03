import crypto from "node:crypto";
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

export async function listSubscriptionPlans(): Promise<StoredSubscriptionPlan[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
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
  }
  return readDb().subscriptionPlans.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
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
}): Promise<StoredCommercialInquiry> {
  const created: StoredCommercialInquiry = {
    id: crypto.randomUUID(),
    inquiryType: input.inquiryType,
    organizationName: input.organizationName,
    contactName: input.contactName,
    email: input.email,
    roleTitle: input.roleTitle,
    ecosystemFocus: input.ecosystemFocus,
    teamSize: input.teamSize,
    message: input.message,
    status: "new",
    createdAt: new Date().toISOString(),
  };

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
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
    if (!error && data) {
      return {
        ...created,
        id: String(data.id),
        createdAt: String(data.created_at ?? created.createdAt),
      };
    }
  }

  const db = readDb();
  db.commercialInquiries.unshift(created);
  writeDb(db);
  return created;
}

export async function listCommercialInquiries(): Promise<StoredCommercialInquiry[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("commercial_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (!error && data) {
      return data.map((row) => ({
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
      }));
    }
  }
  return readDb().commercialInquiries;
}

export async function listFundingOpportunities(): Promise<StoredFundingOpportunity[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("funding_opportunities")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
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
      }));
    }
  }
  return readDb().fundingOpportunities;
}

export async function createFundingOpportunity(
  input: Omit<StoredFundingOpportunity, "id" | "createdAt">
): Promise<StoredFundingOpportunity> {
  const created: StoredFundingOpportunity = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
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
    if (!error && data) {
      return { ...created, id: String(data.id), createdAt: String(data.created_at) };
    }
  }

  const db = readDb();
  db.fundingOpportunities.unshift(created);
  writeDb(db);
  return created;
}

export async function listSalesProspects(): Promise<StoredSalesProspect[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("sales_prospects")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: String(row.id),
        organizationName: String(row.organization_name),
        category: row.category as StoredSalesProspect["category"],
        ecosystem: row.ecosystem ? String(row.ecosystem) : undefined,
        decisionMaker: row.decision_maker ? String(row.decision_maker) : undefined,
        contactChannel: row.contact_channel ? String(row.contact_channel) : undefined,
        stage: row.stage as StoredSalesProspect["stage"],
        estimatedValueUsd:
          row.estimated_value_usd === null ? undefined : Number(row.estimated_value_usd),
        followUpDate: row.follow_up_date ? String(row.follow_up_date) : undefined,
        notes: row.notes ? String(row.notes) : undefined,
        createdAt: String(row.created_at),
      }));
    }
  }
  return readDb().salesProspects;
}

export async function createSalesProspect(
  input: Omit<StoredSalesProspect, "id" | "createdAt">
): Promise<StoredSalesProspect> {
  const created: StoredSalesProspect = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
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
    if (!error && data) {
      return { ...created, id: String(data.id), createdAt: String(data.created_at) };
    }
  }

  const db = readDb();
  db.salesProspects.unshift(created);
  writeDb(db);
  return created;
}

export async function listEcosystemPartnerships(): Promise<StoredEcosystemPartnership[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("ecosystem_partnerships")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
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
  }
  return readDb().ecosystemPartnerships;
}
