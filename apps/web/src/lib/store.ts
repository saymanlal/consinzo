import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { ExecutionMode, RoleName, SubmissionStatus } from "@consinzo/shared";
import type { SubmissionCodeFingerprint } from "./contest-integrity";
import type { EventDetails, EventRegistration } from "./organizer/event-model";
import { getServerEnv } from "./env";

export interface StoredUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  city?: string;
  country?: string;
  githubUrl: string;
  websiteUrl: string;
  xUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  handleExtension?: string;
  passwordHash: string;
  /** Checksummed EVM address when the account signs in with a wallet. Public data only. */
  walletAddress?: string;
  /** E.164 phone number when the account signs in by SMS code. */
  phone?: string;
  /** How the account was first created. */
  authProvider?: "password" | "wallet" | "email-code" | "phone";
  roles: RoleName[];
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  /** Private profiles are visible to their owner only and are left out of search. */
  isPrivate?: boolean;
  status?: "active" | "suspended" | "banned" | "deleted";
  suspendedUntil?: string;
  banReason?: string;
  deletedAt?: string;
  lastSeenAt?: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  createdAt: string;
}

export interface StoredSubmission {
  id: string;
  userId: string;
  challengeSlug: string;
  executionMode: ExecutionMode;
  runnerName: string;
  compilerVersion: string;
  status: SubmissionStatus;
  compiled: boolean;
  score: number;
  maxPoints: number;
  passed: boolean;
  durationMs: number;
  averageGasUsed?: number;
  scoringBreakdown: Record<string, unknown>;
  publicTests: Array<{
    name: string;
    contract: string;
    passed: boolean;
    gasUsed?: number;
    durationMs: number;
    reason?: string;
  }>;
  hiddenSummary?: {
    evaluated: boolean;
    total: number;
    passed: number;
    failed: number;
  };
  sanitizedLogs: string[];
  diagnostics?: Array<{
    severity: "error" | "warning" | "info";
    file: string;
    line?: number;
    column?: number;
    message: string;
  }>;
  fingerprint?: SubmissionCodeFingerprint;
  integrityTelemetry?: {
    blockedClipboardAttempts: number;
    blockedBulkInsertAttempts: number;
  };
  submittedFiles?: Array<{ path: string; content: string }>;
  createdAt: string;
}

export interface StoredUnlock {
  userId: string;
  challengeSlug: string;
  passed: boolean;
  attempts: number;
  bestScore: number;
  solutionUnlocked: boolean;
  unlockedAt?: string;
  /** Set to "credit" when the solution was opened with a solve credit instead of a pass. */
  unlockedWith?: "credit";
}

export interface StoredAuditReport {
  id: string;
  missionSlug: string;
  authorId: string;
  authorUsername: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low" | "informational";
  affectedComponent: string;
  rootCause: string;
  attackScenario: string;
  impact: string;
  proofOfConcept: string;
  recommendedRemediation: string;
  status: "submitted" | "under_review" | "accepted" | "needs_revision";
  reviewerFeedback?: string;
  createdAt: string;
}

export interface ContestAnnouncement {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface ContestFairPlayConfig {
  plagiarismCheckEnabled: boolean;
  similarityThreshold: number;
  lockSolutionsDuringContest: boolean;
  blockCopyPaste?: boolean;
  freezeMinutesBeforeEnd?: number;
}

export interface StoredContestPlagiarismFlag {
  id: string;
  contestSlug: string;
  challengeSlug: string;
  userAId: string;
  userBId: string;
  submissionAId: string;
  submissionBId: string;
  similarityPercent: number;
  exactNormalizedMatch: boolean;
  sharedHashes: number;
  severity: "high" | "critical";
  status: "pending_review" | "confirmed_plagiarism" | "dismissed_false_positive";
  reason: string;
  reviewedBy?: string;
  reviewedAt?: string;
  appealStatus?: "none" | "pending" | "accepted" | "rejected";
  appealNotes?: string;
  reviewerNotes?: string;
  createdAt: string;
}

export interface StoredContestDisqualification {
  contestSlug: string;
  userId: string;
  reason: string;
  flagId?: string;
  disqualifiedBy: string;
  disqualifiedAt: string;
}

export interface StoredContest {
  slug: string;
  title: string;
  description: string;
  contestType: "coding" | "security" | "university" | "sponsored";
  visibility: "public" | "private";
  status?: "draft" | "published" | "paused" | "cancelled" | "archived";
  organizationName?: string;
  timezone?: string;
  minTeamSize?: number;
  maxTeamSize?: number;
  eligibility?: string;
  rules?: string;
  scoringMethod?: "points" | "icpc-penalty";
  fairPlay?: ContestFairPlayConfig;
  announcements?: ContestAnnouncement[];
  startsAt: string;
  endsAt: string;
  challengeSlugs: string[];
  organizerId: string;
  registeredUserIds: string[];
  approvalStatus?: "pending" | "approved" | "rejected";
  leaderboardFrozen?: boolean;
  endedEarlyAt?: string;
  /** Event kind, format, venue, schedule and prizes. Absent on contests made before M10. */
  event?: EventDetails;
  createdAt?: string;
  updatedAt?: string;
}

export type StoredEventRegistration = EventRegistration;

export interface StoredAuditLog {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  reason?: string;
  createdAt: string;
}

export interface StoredSecurityEvent {
  id: string;
  eventType:
    | "login_success"
    | "login_failure"
    | "signup"
    | "rate_limit_hit"
    | "http_401"
    | "http_403"
    | "http_429"
    | "http_5xx"
    | "blocked_request"
    | "sandbox_violation"
    | "suspicious_submission";
  ipAddress: string;
  userId?: string;
  path: string;
  statusCode?: number;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface StoredBlockedIp {
  id: string;
  ipCidr: string;
  reason: string;
  expiresAt?: string;
  createdBy: string;
  createdAt: string;
}

export interface StoredSecurityAlertRule {
  id: string;
  eventType: "brute_force" | "role_change" | "bulk_export" | "sandbox_escape" | "error_spike";
  threshold: number;
  windowMinutes: number;
  channel: "email" | "webhook";
  target: string;
  enabled: boolean;
  updatedBy?: string;
  updatedAt: string;
}

export interface StoredSecurityAlertEvent {
  id: string;
  ruleId?: string;
  eventType: string;
  severity: "low" | "medium" | "high" | "critical";
  summary: string;
  details: Record<string, unknown>;
  delivered: boolean;
  createdAt: string;
}

export interface StoredOrganisation {
  id: string;
  name: string;
  slug: string;
  contactEmail: string;
  verified: boolean;
  ownerUserId?: string;
  createdAt: string;
}

export interface StoredIssuedCertificate {
  id: string;
  certificateCode: string;
  userId: string;
  title: string;
  courseOrContestSlug: string;
  issuedBy: string;
  issuedAt: string;
  revokedAt?: string;
  revokedBy?: string;
  revokeReason?: string;
}
export interface StoredAdminMfaFactor {
  userId: string;
  totpSecretEncrypted: string;
  verified: boolean;
  recoveryCodesHashes: string[];
  lastVerifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAdminSession {
  id: string;
  userId: string;
  tokenHash: string;
  mfaVerifiedAt?: string;
  elevatedUntil?: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: string;
  revokedAt?: string;
  createdAt: string;
}

export interface StoredImpersonationSession {
  id: string;
  adminId: string;
  targetUserId: string;
  reason: string;
  expiresAt: string;
  revokedAt?: string;
  createdAt: string;
}

export interface StoredPointAdjustment {
  id: string;
  userId: string;
  actorId: string;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface StoredContentRevision {
  id: string;
  entityType: "challenge" | "mission" | "course";
  slug: string;
  version: number;
  status: "draft" | "in_review" | "published" | "archived";
  title: string;
  ecosystem?: string;
  difficulty?: string;
  points: number;
  payload: Record<string, unknown>;
  hiddenPayload: Record<string, unknown>;
  authorId: string;
  publishedAt?: string;
  createdAt: string;
}

export interface StoredRunnerHealthEvent {
  id: string;
  ecosystem: string;
  runnerName: string;
  userId?: string;
  isGuest: boolean;
  status: "ok" | "compile_error" | "test_failure" | "timeout" | "runner_error" | "killed";
  durationMs: number;
  queueDepth: number;
  createdAt: string;
}

export interface StoredAnnouncement {
  id: string;
  title: string;
  body: string;
  level: "info" | "warning" | "maintenance";
  active: boolean;
  startsAt: string;
  endsAt?: string;
  createdBy: string;
  createdAt: string;
}

export interface StoredEmailCampaign {
  id: string;
  subject: string;
  body: string;
  audience: string;
  status: "draft" | "queued" | "sent";
  recipientCount: number;
  createdBy: string;
  sentAt?: string;
  createdAt: string;
}

export interface StoredFeatureFlag {
  key: string;
  enabled: boolean;
  description: string;
  rolloutPct: number;
  updatedBy?: string;
  updatedAt: string;
}

export interface StoredDataExportJob {
  id: string;
  requesterId: string;
  dataset: "users" | "submissions" | "competitions" | "certificates" | "feedback" | "audit_logs";
  format: "csv" | "xlsx" | "json";
  includesPii: boolean;
  filters: Record<string, unknown>;
  columns: string[];
  reason: string;
  status: "queued" | "processing" | "ready" | "failed" | "expired";
  rowCount: number;
  downloadTokenHash?: string;
  contentBase64?: string;
  expiresAt: string;
  downloadedAt?: string;
  createdAt: string;
}

export interface StoredAnalyticsEvent {
  id: string;
  eventName: "visit" | "guest_run" | "signup" | "first_submission" | "first_pass";
  userId?: string;
  sessionId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface StoredTeam {
  id: string;
  contestSlug: string;
  name: string;
  captainId: string;
  memberIds: string[];
  createdAt: string;
}

export interface StoredContestScore {
  contestSlug: string;
  userId: string;
  totalScore: number;
  solvedCount?: number;
  penaltyMinutes?: number;
  isDisqualified?: boolean;
  disqualificationReason?: string;
  lastAcceptedAt: string;
}

export interface StoredOtpChallenge {
  channel: "email" | "phone";
  identifier: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

export interface StoredContactMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  rating?: number;
  page?: string;
  userId?: string;
  handled?: boolean;
  handledAt?: string;
  status?: "open" | "in_progress" | "resolved" | "closed";
  assigneeId?: string;
  internalNotes?: string;
  createdAt: string;
}

export interface StoredSubscriptionPlan {
  slug: string;
  name: string;
  tier: "community" | "professional" | "teams" | "enterprise" | "institutional";
  tagline: string;
  monthlyPriceUsd: number | null;
  annualPriceUsd: number | null;
  billingMode: "free" | "self_serve" | "custom_contract";
  entitlements: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface StoredCommercialInquiry {
  id: string;
  inquiryType:
    | "enterprise"
    | "institutional"
    | "ecosystem_partnership"
    | "talent"
    | "demo"
    | "research";
  organizationName: string;
  contactName: string;
  email: string;
  roleTitle?: string;
  ecosystemFocus?: string;
  teamSize?: string;
  message: string;
  status: "new" | "qualified" | "contacted" | "proposal" | "won" | "closed";
  createdAt: string;
}

export interface StoredFundingOpportunity {
  id: string;
  name: string;
  organization: string;
  officialUrl: string;
  category: "public_grant" | "ecosystem_grant" | "accelerator" | "vc" | "research_grant";
  amountRange: string;
  currency: string;
  geographicEligibility: string;
  entityRequirements: string;
  deadline?: string;
  status:
    | "discovered"
    | "under_research"
    | "eligible"
    | "eligibility_unclear"
    | "ineligible"
    | "preparing_application"
    | "submitted"
    | "interview"
    | "accepted"
    | "rejected"
    | "closed";
  dilutionStatus: "non_dilutive" | "equity" | "hybrid" | "unknown";
  notes?: string;
  lastVerifiedAt: string;
  createdAt: string;
}

export interface StoredEcosystemPartnership {
  id: string;
  ecosystemId: string;
  organizationName: string;
  contactName?: string;
  contactChannel?: string;
  proposalSummary: string;
  status: "prospect" | "outreach" | "proposal" | "active" | "renewal" | "paused";
  deliverables: string[];
  renewalDate?: string;
  createdAt: string;
}

export interface StoredSalesProspect {
  id: string;
  organizationName: string;
  category:
    | "protocol"
    | "startup"
    | "audit_firm"
    | "infrastructure"
    | "agency"
    | "university"
    | "fintech";
  ecosystem?: string;
  decisionMaker?: string;
  contactChannel?: string;
  stage:
    | "discovered"
    | "qualified"
    | "contact_identified"
    | "outreach_sent"
    | "response_received"
    | "discovery_meeting"
    | "proposal_submitted"
    | "negotiation"
    | "contract_signed"
    | "delivery"
    | "renewal";
  estimatedValueUsd?: number;
  followUpDate?: string;
  notes?: string;
  createdAt: string;
}

export type ProfileReactionKind = "heart" | "fire" | "rocket" | "shield" | "bolt";

export interface StoredProfileFollow {
  followerUserId: string;
  followingUserId: string;
  createdAt: string;
}

export interface StoredProfileReaction {
  targetUserId: string;
  reactorKey: string;
  reaction: ProfileReactionKind;
  createdAt: string;
}

export interface StoredTheorySubmissionRecord {
  questionId: string;
  submittedAnswer: string;
  correct: boolean;
  answeredAt: string;
}

export interface StoredAcademyCourseProgress {
  userId: string;
  courseSlug: string;
  completedLessonIds: string[];
  theoryAnswers: Record<string, StoredTheorySubmissionRecord>;
  updatedAt: string;
}

export interface LocalDatabase {
  users: StoredUser[];
  submissions: StoredSubmission[];
  unlocks: StoredUnlock[];
  bookmarks: Array<{ userId: string; challengeSlug: string; createdAt: string }>;
  achievements: Array<{ userId: string; achievementId: string; awardedAt: string }>;
  follows: StoredProfileFollow[];
  reactions: StoredProfileReaction[];
  academyProgress: StoredAcademyCourseProgress[];
  auditReports: StoredAuditReport[];
  contests: StoredContest[];
  teams: StoredTeam[];
  contestScores: StoredContestScore[];
  contestPlagiarismFlags: StoredContestPlagiarismFlag[];
  contestDisqualifications: StoredContestDisqualification[];
  eventRegistrations: StoredEventRegistration[];
  adminAuditLogs: StoredAuditLog[];
  contactMessages: StoredContactMessage[];
  otpChallenges: StoredOtpChallenge[];
  subscriptionPlans: StoredSubscriptionPlan[];
  commercialInquiries: StoredCommercialInquiry[];
  fundingOpportunities: StoredFundingOpportunity[];
  ecosystemPartnerships: StoredEcosystemPartnership[];
  salesProspects: StoredSalesProspect[];
  adminMfaFactors: StoredAdminMfaFactor[];
  adminSessions: StoredAdminSession[];
  adminImpersonationSessions: StoredImpersonationSession[];
  pointAdjustments: StoredPointAdjustment[];
  analyticsEvents: StoredAnalyticsEvent[];
  contentRevisions: StoredContentRevision[];
  runnerHealthEvents: StoredRunnerHealthEvent[];
  announcements: StoredAnnouncement[];
  emailCampaigns: StoredEmailCampaign[];
  featureFlags: StoredFeatureFlag[];
  systemSettings: Record<string, unknown>;
  dataExportJobs: StoredDataExportJob[];
  securityEvents: StoredSecurityEvent[];
  blockedIps: StoredBlockedIp[];
  securityAlertRules: StoredSecurityAlertRule[];
  securityAlertEvents: StoredSecurityAlertEvent[];
  organisations: StoredOrganisation[];
  issuedCertificates: StoredIssuedCertificate[];
}

function resolveDbPath(): string {
  const { dataDir } = getServerEnv();
  // Vercel serverless filesystem (/var/task) is read-only; use /tmp for ephemeral local fallback
  if (process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDir = path.join("/tmp", "consinzo-data");
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, "consinzo-db.json");
  }
  const candidates = [
    path.resolve(process.cwd(), dataDir),
    path.resolve(process.cwd(), "../..", dataDir),
  ];
  const baseDir = fs.existsSync(path.resolve(process.cwd(), "content"))
    ? candidates[0]!
    : candidates[1]!;
  fs.mkdirSync(baseDir, { recursive: true });
  return path.join(baseDir, "consinzo-db.json");
}

/**
 * Two placeholder contests used to ship in the seed. They were never run, so they are no
 * longer seeded and are dropped from databases that still carry them.
 */
const RETIRED_DEMO_CONTEST_SLUGS = new Set(["evm-security-sprint-01", "near-ts-builder-sprint-01"]);
function isRetiredDemoContest(contest: StoredContest): boolean {
  return contest.organizerId === "system" && RETIRED_DEMO_CONTEST_SLUGS.has(contest.slug);
}

function initialSeedDb(): LocalDatabase {
  return {
    users: [],
    submissions: [],
    unlocks: [],
    bookmarks: [],
    achievements: [],
    follows: [],
    reactions: [],
    academyProgress: [],
    auditReports: [],
    contests: [],
    teams: [],
    contestScores: [],
    contestPlagiarismFlags: [],
    contestDisqualifications: [],
    eventRegistrations: [],
    adminAuditLogs: [],
    contactMessages: [],
    otpChallenges: [],
    subscriptionPlans: [
      {
        slug: "community",
        name: "Community",
        tier: "community",
        tagline:
          "Free access to public blockchain engineering challenges, Academy tracks, and verified developer portfolios.",
        monthlyPriceUsd: 0,
        annualPriceUsd: 0,
        billingMode: "free",
        entitlements: [
          "Public SolveDeck challenges",
          "Academy learning paths & Knowledge Hub",
          "Public developer portfolio (/u/username)",
          "Community competitions",
        ],
        isActive: true,
        sortOrder: 1,
      },
      {
        slug: "professional",
        name: "Professional",
        tier: "professional",
        tagline:
          "Extended workspace runs, advanced Security Arena & Protocol Lab tracks, and verified skill assessments.",
        monthlyPriceUsd: 29,
        annualPriceUsd: 290,
        billingMode: "self_serve",
        entitlements: [
          "Extended daily execution runs",
          "Advanced Security & Protocol Labs",
          "Verified skill assessments",
          "Downloadable completion certificates",
        ],
        isActive: true,
        sortOrder: 2,
      },
      {
        slug: "teams",
        name: "Teams",
        tier: "teams",
        tagline:
          "Collaborative project workspaces, team assessments, and shared engineering analytics for Web3 teams.",
        monthlyPriceUsd: 99,
        annualPriceUsd: 990,
        billingMode: "self_serve",
        entitlements: [
          "Up to 10 team seats",
          "Shared CONSINZO Studio workspaces",
          "Team assessment benchmarks",
          "Priority execution queue",
        ],
        isActive: true,
        sortOrder: 3,
      },
      {
        slug: "enterprise",
        name: "Enterprise",
        tier: "enterprise",
        tagline:
          "Private challenges, candidate technical assessments, organization workspaces, API access, and dedicated support.",
        monthlyPriceUsd: null,
        annualPriceUsd: null,
        billingMode: "custom_contract",
        entitlements: [
          "Private challenge & security lab authoring",
          "Candidate technical assessments",
          "Organization workspace & RBAC",
          "REST API access & audit logs",
          "Dedicated onboarding & SLA",
        ],
        isActive: true,
        sortOrder: 4,
      },
      {
        slug: "institutional",
        name: "Institutional",
        tier: "institutional",
        tagline:
          "University & bootcamp cohort management, faculty dashboards, practical assignments, and placement readiness.",
        monthlyPriceUsd: null,
        annualPriceUsd: null,
        billingMode: "custom_contract",
        entitlements: [
          "Faculty & student cohort workspaces",
          "Automated assignment grading",
          "Department & placement analytics",
          "Inter-university competitions",
          "Ecosystem-aligned curriculum",
        ],
        isActive: true,
        sortOrder: 5,
      },
    ],
    commercialInquiries: [],
    fundingOpportunities: [
      {
        id: "seed-esp-ethereum",
        name: "Ecosystem Support Program (ESP)",
        organization: "Ethereum Foundation",
        officialUrl: "https://esp.ethereum.foundation/",
        category: "ecosystem_grant",
        amountRange: "Verify on official portal",
        currency: "USD",
        geographicEligibility: "Global",
        entityRequirements: "Individual or incorporated entity (verify per track)",
        status: "under_research",
        dilutionStatus: "non_dilutive",
        notes: "Developer tooling, security education, and public goods infrastructure.",
        lastVerifiedAt: "2026-12-03",
        createdAt: "2026-12-03T00:00:00.000Z",
      },
      {
        id: "seed-sisfs-india",
        name: "Startup India Seed Fund Scheme (SISFS)",
        organization: "DPIIT / Startup India",
        officialUrl: "https://seedfund.startupindia.gov.in/",
        category: "public_grant",
        amountRange: "Verify on official portal",
        currency: "INR",
        geographicEligibility: "India",
        entityRequirements: "DPIIT-recognized Private Limited / LLP incorporated in India",
        status: "eligibility_unclear",
        dilutionStatus: "hybrid",
        notes: "Requires verifying incorporated entity status and incubator-level blockchain acceptance.",
        lastVerifiedAt: "2026-12-03",
        createdAt: "2026-12-03T00:00:00.000Z",
      },
      {
        id: "seed-stellar-scf",
        name: "Stellar Community Fund (SCF)",
        organization: "Stellar Development Foundation",
        officialUrl: "https://communityfund.stellar.org/",
        category: "ecosystem_grant",
        amountRange: "Verify on official portal",
        currency: "XLM / USD",
        geographicEligibility: "Global",
        entityRequirements: "Open to global builders; KYC required upon award",
        status: "under_research",
        dilutionStatus: "non_dilutive",
        notes: "Relevant for Soroban developer onboarding, challenges, and tooling.",
        lastVerifiedAt: "2026-12-03",
        createdAt: "2026-12-03T00:00:00.000Z",
      },
    ],
    ecosystemPartnerships: [],
    salesProspects: [],
    adminMfaFactors: [],
    adminSessions: [],
    adminImpersonationSessions: [],
    pointAdjustments: [],
    analyticsEvents: [],
    contentRevisions: [],
    runnerHealthEvents: [],
    announcements: [],
    emailCampaigns: [],
    featureFlags: [],
    systemSettings: {},
    dataExportJobs: [],
    securityEvents: [],
    blockedIps: [],
    securityAlertRules: [],
    securityAlertEvents: [],
    organisations: [],
    issuedCertificates: [],
  };
}

let cachedSeedTemplate: LocalDatabase | null = null;
function getSeedTemplate(): LocalDatabase {
  if (!cachedSeedTemplate) cachedSeedTemplate = initialSeedDb();
  return cachedSeedTemplate;
}

let cachedDbEntry: { dbPath: string; mtimeMs: number; snapshot: LocalDatabase } | null = null;

export function readDb(): LocalDatabase {
  const dbPath = resolveDbPath();
  if (!fs.existsSync(dbPath)) {
    const seed = initialSeedDb();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), "utf8");
    cachedDbEntry = {
      dbPath,
      mtimeMs: fs.statSync(dbPath).mtimeMs,
      snapshot: structuredClone(seed),
    };
    return seed;
  }
  try {
    const mtimeMs = fs.statSync(dbPath).mtimeMs;
    if (cachedDbEntry && cachedDbEntry.dbPath === dbPath && cachedDbEntry.mtimeMs === mtimeMs) {
      return structuredClone(cachedDbEntry.snapshot);
    }

    const template = getSeedTemplate();
    const parsed = JSON.parse(fs.readFileSync(dbPath, "utf8")) as Partial<LocalDatabase>;
    const hydrated: LocalDatabase = {
      ...structuredClone(template),
      ...parsed,
      contests: (parsed.contests ?? []).filter((c) => !isRetiredDemoContest(c)),
      teams: parsed.teams ?? [],
      contestScores: parsed.contestScores ?? [],
      contestPlagiarismFlags: parsed.contestPlagiarismFlags ?? [],
      contestDisqualifications: parsed.contestDisqualifications ?? [],
      eventRegistrations: parsed.eventRegistrations ?? [],
      follows: parsed.follows ?? [],
      reactions: parsed.reactions ?? [],
      academyProgress: parsed.academyProgress ?? [],
      subscriptionPlans:
        parsed.subscriptionPlans && parsed.subscriptionPlans.length > 0
          ? parsed.subscriptionPlans
          : structuredClone(template.subscriptionPlans),
      commercialInquiries: parsed.commercialInquiries ?? [],
      fundingOpportunities:
        parsed.fundingOpportunities && parsed.fundingOpportunities.length > 0
          ? parsed.fundingOpportunities
          : structuredClone(template.fundingOpportunities),
      ecosystemPartnerships: parsed.ecosystemPartnerships ?? [],
      salesProspects: parsed.salesProspects ?? [],
      adminMfaFactors: parsed.adminMfaFactors ?? [],
      adminSessions: parsed.adminSessions ?? [],
      adminImpersonationSessions: parsed.adminImpersonationSessions ?? [],
      pointAdjustments: parsed.pointAdjustments ?? [],
      analyticsEvents: parsed.analyticsEvents ?? [],
      contentRevisions: parsed.contentRevisions ?? [],
      runnerHealthEvents: parsed.runnerHealthEvents ?? [],
      announcements: parsed.announcements ?? [],
      emailCampaigns: parsed.emailCampaigns ?? [],
      featureFlags: parsed.featureFlags ?? [],
      systemSettings: parsed.systemSettings ?? {},
      dataExportJobs: parsed.dataExportJobs ?? [],
      securityEvents: parsed.securityEvents ?? [],
      blockedIps: parsed.blockedIps ?? [],
      securityAlertRules: parsed.securityAlertRules ?? [],
      securityAlertEvents: parsed.securityAlertEvents ?? [],
      organisations: parsed.organisations ?? [],
      issuedCertificates: parsed.issuedCertificates ?? [],
    };
    cachedDbEntry = { dbPath, mtimeMs, snapshot: structuredClone(hydrated) };
    return hydrated;
  } catch {
    const seed = initialSeedDb();
    fs.writeFileSync(dbPath, JSON.stringify(seed, null, 2), "utf8");
    cachedDbEntry = {
      dbPath,
      mtimeMs: fs.statSync(dbPath).mtimeMs,
      snapshot: structuredClone(seed),
    };
    return seed;
  }
}

export function writeDb(db: LocalDatabase): void {
  const dbPath = resolveDbPath();
  const tmpPath = `${dbPath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, dbPath);
  cachedDbEntry = {
    dbPath,
    mtimeMs: fs.statSync(dbPath).mtimeMs,
    snapshot: structuredClone(db),
  };
}
