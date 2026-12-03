import { NextResponse } from "next/server";
import { z } from "zod";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { requireAdminRole } from "@/lib/auth";
import { listPublishedChallenges } from "@/lib/challenges";
import {
  createFundingOpportunity,
  listCommercialInquiries,
  listEcosystemPartnerships,
  listFundingOpportunities,
  listSalesProspects,
  createSalesProspect,
} from "@/lib/company-adapter";
import { getAdminStatsSnapshot, listContestsWithCounts } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const CreateFundingSchema = z.object({
  kind: z.literal("funding"),
  name: z.string().trim().min(3).max(160),
  organization: z.string().trim().min(2).max(120),
  officialUrl: z.string().url().max(300),
  category: z.enum(["public_grant", "ecosystem_grant", "accelerator", "vc", "research_grant"]),
  amountRange: z.string().trim().min(2).max(80),
  currency: z.string().trim().min(2).max(16).default("USD"),
  geographicEligibility: z.string().trim().min(2).max(120),
  entityRequirements: z.string().trim().min(2).max(200),
  deadline: z.string().trim().max(40).optional(),
  status: z
    .enum([
      "discovered",
      "under_research",
      "eligible",
      "eligibility_unclear",
      "ineligible",
      "preparing_application",
      "submitted",
      "interview",
      "accepted",
      "rejected",
      "closed",
    ])
    .default("under_research"),
  dilutionStatus: z.enum(["non_dilutive", "equity", "hybrid", "unknown"]).default("non_dilutive"),
  notes: z.string().trim().max(1000).optional(),
});

const CreateProspectSchema = z.object({
  kind: z.literal("prospect"),
  organizationName: z.string().trim().min(2).max(120),
  category: z.enum([
    "protocol",
    "startup",
    "audit_firm",
    "infrastructure",
    "agency",
    "university",
    "fintech",
  ]),
  ecosystem: z.string().trim().max(80).optional(),
  decisionMaker: z.string().trim().max(100).optional(),
  contactChannel: z.string().trim().max(160).optional(),
  stage: z
    .enum([
      "discovered",
      "qualified",
      "contact_identified",
      "outreach_sent",
      "response_received",
      "discovery_meeting",
      "proposal_submitted",
      "negotiation",
      "contract_signed",
      "delivery",
      "renewal",
    ])
    .default("discovered"),
  estimatedValueUsd: z.number().int().min(0).max(10_000_000).optional(),
  followUpDate: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const FounderCreateSchema = z.discriminatedUnion("kind", [
  CreateFundingSchema,
  CreateProspectSchema,
]);

export async function GET() {
  try {
    const user = await requireAdminRole(["platform_admin", "super_admin"]);
    const [adminOverview, contests, inquiries, funding, partnerships, prospects] =
      await Promise.all([
        getAdminStatsSnapshot(),
        listContestsWithCounts(),
        listCommercialInquiries(),
        listFundingOpportunities(),
        listEcosystemPartnerships(),
        listSalesProspects(),
      ]);

    const challenges = listPublishedChallenges();
    const verifiedEcosystems = ECOSYSTEM_REGISTRY.filter((e) => e.supportLevel >= 3).length;

    return NextResponse.json({
      founder: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
      },
      product: {
        registeredUsers: adminOverview.registeredUsers,
        totalSubmissions: adminOverview.totalSubmissions,
        publishedChallenges: challenges.length,
        activeContests: contests.length,
        verifiedEcosystems,
        pendingAuditReports: adminOverview.pendingAuditReports,
      },
      inquiries,
      fundingOpportunities: funding,
      partnerships,
      salesProspects: prospects,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminRole(["platform_admin", "super_admin"]);
    const body = FounderCreateSchema.parse(await req.json());
    if (body.kind === "funding") {
      const created = await createFundingOpportunity({
        name: body.name,
        organization: body.organization,
        officialUrl: body.officialUrl,
        category: body.category,
        amountRange: body.amountRange,
        currency: body.currency,
        geographicEligibility: body.geographicEligibility,
        entityRequirements: body.entityRequirements,
        deadline: body.deadline,
        status: body.status,
        dilutionStatus: body.dilutionStatus,
        notes: body.notes,
        lastVerifiedAt: new Date().toISOString().slice(0, 10),
      });
      return NextResponse.json({ created }, { status: 201 });
    }

    const created = await createSalesProspect({
      organizationName: body.organizationName,
      category: body.category,
      ecosystem: body.ecosystem,
      decisionMaker: body.decisionMaker,
      contactChannel: body.contactChannel,
      stage: body.stage,
      estimatedValueUsd: body.estimatedValueUsd,
      followUpDate: body.followUpDate,
      notes: body.notes,
    });
    return NextResponse.json({ created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
