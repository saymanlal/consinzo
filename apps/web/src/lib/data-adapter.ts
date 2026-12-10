import crypto from "node:crypto";
import type { ExecutionMode, RoleName, SubmissionStatus } from "@consinzo/shared";
import { ConsinzoError } from "@consinzo/shared";
import { ECOSYSTEM_REGISTRY } from "@consinzo/ecosystem-registry";
import { getAchievementMeta } from "./achievements";
import { getPublicChallengeBySlug } from "./challenges";
import { getServerEnv } from "./env";
import { ProfileSearchEngine, type SearchableProfile } from "./profile-search";
import { emptyReactionCounts, getProfileSocialGraph } from "./social";
import {
  classifyPlagiarismSeverity,
  compareCodeFingerprints,
  computeFairTeamScore,
  computeIcpcPenaltyMinutes,
  type SubmissionCodeFingerprint,
} from "./contest-integrity";
import {
  isContestActiveWindow,
  normalizeFairPlayConfig,
  recalculateLocalUserContestScore,
  scanContestSubmissionForPlagiarismLocal,
} from "./contest-fairness";
import {
  readDb,
  writeDb,
  type ContestFairPlayConfig,
  type ProfileReactionKind,
  type StoredAuditLog,
  type StoredAuditReport,
  type StoredContest,
  type StoredSubmission,
  type StoredUnlock,
  type StoredUser,
} from "./store";
import { getSupabaseAdminClient } from "./supabase";

export {
  PROFILE_REACTION_KINDS,
  getProfileSocialGraph,
  getProfileSocialState,
  listProfileConnections,
  setProfileFollow,
  setProfilePrivacy,
  setProfileReaction,
  type ConnectionKind,
  type ProfileConnection,
  type ProfileConnectionPage,
  type ProfileReactionSummary,
  type ProfileSocialGraph,
} from "./social";

import { buildActivityCalendar, emptyActivityCalendar, type ActivityCalendar } from "./activity";

export interface StreakStats {
  currentDays: number;
  longestDays: number;
}

export function computeStreakStats(timestamps: string[], referenceNowMs = Date.now()): StreakStats {
  const uniqueDays = Array.from(
    new Set(
      timestamps
        .map((ts) => Date.parse(ts))
        .filter((ms) => Number.isFinite(ms))
        .map((ms) => {
          const d = new Date(ms);
          return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
        })
    )
  ).sort((a, b) => a - b);

  if (uniqueDays.length === 0) return { currentDays: 0, longestDays: 0 };

  const dayMs = 86_400_000;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const cur = uniqueDays[i];
    const prev = uniqueDays[i - 1];
    if (cur !== undefined && prev !== undefined && cur - prev === dayMs) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const nowDate = new Date(referenceNowMs);
  const todayUtc = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
  const latestDay = uniqueDays[uniqueDays.length - 1];
  let current = 0;
  if (latestDay !== undefined && todayUtc - latestDay <= dayMs) {
    current = 1;
    for (let i = uniqueDays.length - 2; i >= 0; i--) {
      const next = uniqueDays[i + 1];
      const cur = uniqueDays[i];
      if (next !== undefined && cur !== undefined && next - cur === dayMs) current += 1;
      else break;
    }
  }
  return { currentDays: current, longestDays: longest };
}

function collectMilestoneBadgeIds(params: {
  passedSlugs: Set<string>;
  isSecurityMission: boolean;
  totalAttempts: number;
  score: number;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  streakLongestDays: number;
}): string[] {
  const ids: string[] = ["first-verified-pass"];
  if (params.isSecurityMission) ids.push("security-defender");
  if (params.totalAttempts === 1 && params.score >= 95) ids.push("zero-hint-purist");

  if (params.passedSlugs.has("erc20-token-vault") && params.passedSlugs.has("erc721-royalty-nft")) {
    ids.push("evm-token-architect");
  }
  if (
    params.passedSlugs.has("constant-product-amm") &&
    params.passedSlugs.has("erc4626-tokenized-vault")
  ) {
    ids.push("defi-protocol-builder");
  }
  if (params.passedSlugs.has("near-counter-contract") && params.passedSlugs.has("near-dao-voting")) {
    ids.push("near-ts-architect");
  }

  const ecosystems = new Set<string>();
  const categories = new Set<string>();
  let hasSecurity = params.isSecurityMission;
  let hasDefiOrProtocol = false;
  for (const slug of params.passedSlugs) {
    const chal = getPublicChallengeBySlug(slug)?.manifest;
    if (chal?.ecosystem) ecosystems.add(chal.ecosystem);
    if (chal?.category) categories.add(chal.category);
    if (chal?.is_security_mission) hasSecurity = true;
    if (chal?.category === "defi-engineering" || chal?.category === "protocol-implementation") {
      hasDefiOrProtocol = true;
    }
  }
  if (params.passedSlugs.has("erc20-token-vault")) ids.push("token-minter");
  if (hasSecurity) ids.push("security-spotter");
  if (hasDefiOrProtocol) ids.push("protocol-apprentice");
  if (categories.size >= 3) ids.push("early-explorer");
  if (ecosystems.has("near")) ids.push("near-starter");
  if (ecosystems.has("ethereum-evm") && ecosystems.has("near")) {
    ids.push("cross-chain-polyglot");
  }

  if (params.securityMissionsCompleted >= 3) ids.push("bounty-hunter");
  if (params.securityMissionsCompleted >= 5) ids.push("security-arena-specialist");
  if (params.securityMissionsCompleted >= 10) ids.push("legend-grand-auditor");
  if (params.totalPoints >= 10_000) ids.push("legend-10k-titan");
  if (params.challengesCompleted >= 20) ids.push("legend-consummate-architect");

  if (params.streakLongestDays >= 3) ids.push("streak-spark-3");
  if (params.streakLongestDays >= 7) ids.push("streak-iron-7");
  if (params.streakLongestDays >= 30) ids.push("streak-inferno-30");
  return ids;
}

export interface PublicProfileView {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  city: string;
  country: string;
  githubUrl: string;
  websiteUrl: string;
  xUrl: string;
  linkedinUrl: string;
  avatarUrl: string;
  handleExtension: string;
  roles: RoleName[];
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  /** Public wallet address, if the account is linked to one. Never a key or phrase. */
  walletAddress?: string;
  phone?: string;
  authProvider?: string;
  /** When true, only the owner can open the portfolio, lists, and reactions. */
  isPrivate: boolean;
}

/** Challenge ids never change, so one lookup per slug per server instance is enough. */
const challengeIdCache = new Map<string, string>();

function logChallengeSync(step: string, slug: string, error: { code?: string; message?: string }) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service: "consinzo-web",
      level: "error",
      event: "challenge_sync_failed",
      step,
      slug,
      errorCode: error.code,
      errorMessage: error.message,
    })
  );
}

function humanizeCategoryId(id: string): string {
  return id
    .split("-")
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/**
 * The database id of a challenge. When the row is missing it is created from the manifest,
 * together with the ecosystem, category and language rows it points to, so a challenge that
 * was published without running the sync script can still take submissions.
 */
async function resolveSupabaseChallengeId(slug: string): Promise<string | null> {
  const cached = challengeIdCache.get(slug);
  if (cached) return cached;

  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const { data: existing, error: lookupError } = await supabase
    .from("challenges")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (lookupError) logChallengeSync("lookup", slug, lookupError);

  if (existing?.id) {
    challengeIdCache.set(slug, existing.id as string);
    return existing.id as string;
  }

  const challenge = getPublicChallengeBySlug(slug);
  if (!challenge) return null;
  const m = challenge.manifest;
  const languageId = `${m.ecosystem}-${m.language.toLowerCase()}`;

  // Parents first: challenges has foreign keys to all three.
  const eco = ECOSYSTEM_REGISTRY.find((e) => e.id === m.ecosystem);
  const [ecoRes, catRes] = await Promise.all([
    eco
      ? supabase.from("ecosystems").upsert(
          {
            id: eco.id,
            name: eco.name,
            short_name: eco.shortName,
            adapter_id: eco.adapterId,
            support_level: eco.supportLevel,
            architecture_notes: eco.architectureNotes,
            official_docs_url: eco.officialDocsUrl,
          },
          { onConflict: "id", ignoreDuplicates: true }
        )
      : Promise.resolve({ error: null }),
    supabase
      .from("challenge_categories")
      .upsert(
        { id: m.category, label: humanizeCategoryId(m.category) },
        { onConflict: "id", ignoreDuplicates: true }
      ),
  ]);
  if (ecoRes.error) logChallengeSync("ecosystem", slug, ecoRes.error);
  if (catRes.error) logChallengeSync("category", slug, catRes.error);

  const { error: langError } = await supabase.from("languages").upsert(
    {
      id: languageId,
      name: m.language,
      monaco_language_id: m.language.toLowerCase() === "solidity" ? "sol" : m.language.toLowerCase(),
      ecosystem_id: m.ecosystem,
    },
    { onConflict: "id" }
  );
  if (langError) logChallengeSync("language", slug, langError);

  const { data: inserted, error } = await supabase
    .from("challenges")
    .upsert(
      {
        slug: m.slug,
        title: m.title,
        description: m.description,
        ecosystem_id: m.ecosystem,
        language_id: languageId,
        category_id: m.category,
        difficulty: m.difficulty,
        publication_status: m.publication_status,
        is_security_mission: m.is_security_mission,
        max_points: m.scoring.max_points,
      },
      { onConflict: "slug" }
    )
    .select("id")
    .single();

  if (error || !inserted) {
    if (error) logChallengeSync("challenge", slug, error);
    return null;
  }
  challengeIdCache.set(slug, inserted.id as string);
  return inserted.id as string;
}

/** The parts of a Supabase auth user (or of verified JWT claims) a profile view needs. */
export interface KnownAuthUser {
  email?: string | null;
  phone?: string | null;
  user_metadata?: Record<string, unknown> | null;
  app_metadata?: Record<string, unknown> | null;
}

/**
 * Loads a profile with its roles in one parallel batch.
 *
 * Pass `knownAuth` when the caller already holds the auth user (sign-in response or
 * verified session claims): the auth admin lookup, the slowest of the three calls, is then
 * skipped entirely.
 */
export async function getUserProfileById(
  userId: string,
  knownAuth?: KnownAuthUser
): Promise<PublicProfileView | null> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const [{ data: profile }, { data: roleRows }, authUser] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("roles(name)").eq("user_id", userId),
      knownAuth
        ? Promise.resolve(knownAuth)
        : supabase.auth.admin
            .getUserById(userId)
            .then((res) => (res.data?.user ?? null) as KnownAuthUser | null)
            .catch(() => null),
    ]);
    if (!profile) return null;
    const authData = { user: authUser };

    const roles: RoleName[] =
      (roleRows ?? [])
        .map((r: { roles?: { name?: string } | Array<{ name?: string }> | null }) => {
          const rel = Array.isArray(r.roles) ? r.roles[0] : r.roles;
          return rel?.name as RoleName | undefined;
        })
        .filter((x): x is RoleName => Boolean(x)) || [];

    const meta = (authData?.user?.user_metadata ?? {}) as Record<string, unknown>;

    return {
      id: profile.id,
      email: authData?.user?.email ?? "",
      username: profile.username,
      displayName: profile.display_name,
      bio: profile.bio ?? "",
      city: profile.city ?? (typeof meta.city === "string" ? meta.city : ""),
      country: profile.country ?? (typeof meta.country === "string" ? meta.country : ""),
      githubUrl: profile.github_url ?? "",
      websiteUrl: profile.website_url ?? "",
      xUrl: profile.x_url ?? (typeof meta.x_url === "string" ? meta.x_url : ""),
      linkedinUrl:
        profile.linkedin_url ?? (typeof meta.linkedin_url === "string" ? meta.linkedin_url : ""),
      avatarUrl: profile.avatar_url ?? "",
      handleExtension:
        profile.handle_extension ??
        (typeof meta.handle_extension === "string" ? meta.handle_extension : ""),
      roles: roles.length > 0 ? roles : ["developer"],
      totalPoints: profile.total_points ?? 0,
      challengesCompleted: profile.challenges_completed ?? 0,
      securityMissionsCompleted: profile.security_missions_completed ?? 0,
      walletAddress: profile.wallet_address ?? undefined,
      phone: profile.phone ?? authData?.user?.phone ?? undefined,
      authProvider:
        profile.auth_provider ?? (authData?.user?.app_metadata?.provider as string | undefined) ?? undefined,
      isPrivate: profile.is_private === true,
    };
  }

  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return null;
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    displayName: u.displayName,
    bio: u.bio,
    city: u.city ?? "",
    country: u.country ?? "",
    githubUrl: u.githubUrl,
    websiteUrl: u.websiteUrl,
    xUrl: u.xUrl ?? "",
    linkedinUrl: u.linkedinUrl ?? "",
    avatarUrl: u.avatarUrl ?? "",
    handleExtension: u.handleExtension ?? "",
    roles: u.roles,
    totalPoints: u.totalPoints,
    challengesCompleted: u.challengesCompleted,
    securityMissionsCompleted: u.securityMissionsCompleted,
    walletAddress: u.walletAddress,
    phone: u.phone,
    authProvider: u.authProvider ?? "password",
    isPrivate: u.isPrivate === true,
  };
}

export async function updateUserProfileSafe(
  userId: string,
  updates: {
    displayName?: string;
    bio?: string;
    city?: string;
    country?: string;
    githubUrl?: string;
    websiteUrl?: string;
    xUrl?: string;
    linkedinUrl?: string;
    avatarUrl?: string;
    handleExtension?: string;
  }
): Promise<PublicProfileView | null> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const basePatch: Record<string, string | null> = { updated_at: new Date().toISOString() };
    if (updates.displayName !== undefined) basePatch.display_name = updates.displayName;
    if (updates.bio !== undefined) basePatch.bio = updates.bio;
    if (updates.githubUrl !== undefined) basePatch.github_url = updates.githubUrl;
    if (updates.websiteUrl !== undefined) basePatch.website_url = updates.websiteUrl;
    if (updates.avatarUrl !== undefined) basePatch.avatar_url = updates.avatarUrl || null;

    const fullPatch: Record<string, string | null> = { ...basePatch };
    if (updates.city !== undefined) fullPatch.city = updates.city;
    if (updates.country !== undefined) fullPatch.country = updates.country;
    if (updates.xUrl !== undefined) fullPatch.x_url = updates.xUrl;
    if (updates.linkedinUrl !== undefined) fullPatch.linkedin_url = updates.linkedinUrl;
    if (updates.handleExtension !== undefined) fullPatch.handle_extension = updates.handleExtension;

    const { error } = await supabase.from("profiles").update(fullPatch).eq("id", userId);
    if (error) {
      if (Object.keys(basePatch).length > 1) {
        // Fallback if 0008/0009 profile columns have not yet run on Supabase
        await supabase.from("profiles").update(basePatch).eq("id", userId);
      }
      // Preserve extended fields in auth user_metadata until migrations 0008/0009 run
      const { data: existingAuth } = await supabase.auth.admin.getUserById(userId);
      const prevMeta = (existingAuth?.user?.user_metadata ?? {}) as Record<string, unknown>;
      await supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          ...prevMeta,
          ...(updates.city !== undefined ? { city: updates.city } : {}),
          ...(updates.country !== undefined ? { country: updates.country } : {}),
          ...(updates.xUrl !== undefined ? { x_url: updates.xUrl } : {}),
          ...(updates.linkedinUrl !== undefined ? { linkedin_url: updates.linkedinUrl } : {}),
          ...(updates.handleExtension !== undefined
            ? { handle_extension: updates.handleExtension }
            : {}),
        },
      });
    }
    await maybeAwardSocialConnector(userId);
    return getUserProfileById(userId);
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  if (updates.displayName !== undefined) user.displayName = updates.displayName;
  if (updates.bio !== undefined) user.bio = updates.bio;
  if (updates.city !== undefined) user.city = updates.city;
  if (updates.country !== undefined) user.country = updates.country;
  if (updates.githubUrl !== undefined) user.githubUrl = updates.githubUrl;
  if (updates.websiteUrl !== undefined) user.websiteUrl = updates.websiteUrl;
  if (updates.xUrl !== undefined) user.xUrl = updates.xUrl;
  if (updates.linkedinUrl !== undefined) user.linkedinUrl = updates.linkedinUrl;
  if (updates.avatarUrl !== undefined) user.avatarUrl = updates.avatarUrl || undefined;
  if (updates.handleExtension !== undefined) {
    user.handleExtension = updates.handleExtension || undefined;
  }
  writeDb(db);
  await maybeAwardSocialConnector(userId);
  return getUserProfileById(userId);
}

export async function updateAccountEmail(userId: string, rawEmail: string): Promise<string> {
  const normEmail = rawEmail.trim().toLowerCase();
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      email: normEmail,
      email_confirm: true,
    });
    if (error) {
      const conflict = /already|exists|registered/i.test(error.message);
      throw new ConsinzoError(
        conflict ? "EMAIL_EXISTS" : "EMAIL_UPDATE_FAILED",
        conflict ? "An account with this email already exists." : error.message,
        conflict ? 409 : 400
      );
    }
    return normEmail;
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  if (db.users.some((u) => u.id !== userId && u.email === normEmail)) {
    throw new ConsinzoError("EMAIL_EXISTS", "An account with this email already exists.", 409);
  }
  user.email = normEmail;
  writeDb(db);
  return normEmail;
}

export async function updateAccountWallet(
  userId: string,
  address: string | null
): Promise<string | null> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    if (address) {
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .ilike("wallet_address", address)
        .neq("id", userId)
        .maybeSingle();
      if (existing) {
        throw new ConsinzoError(
          "WALLET_IN_USE",
          "This wallet address is already connected to another account.",
          409
        );
      }
    } else {
      const { data: authRes } = await supabase.auth.admin.getUserById(userId);
      const email = authRes?.user?.email ?? "";
      const phone = authRes?.user?.phone ?? "";
      if ((!email || email.endsWith("@wallet.consinzo.local")) && !phone) {
        throw new ConsinzoError(
          "CANNOT_UNLINK_LAST_AUTH",
          "Add an email address before disconnecting your only wallet sign-in.",
          400
        );
      }
    }
    await supabase
      .from("profiles")
      .update({ wallet_address: address, updated_at: new Date().toISOString() })
      .eq("id", userId);
    await maybeAwardSocialConnector(userId);
    return address;
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);

  if (address) {
    const taken = db.users.some(
      (u) => u.id !== userId && u.walletAddress?.toLowerCase() === address.toLowerCase()
    );
    if (taken) {
      throw new ConsinzoError(
        "WALLET_IN_USE",
        "This wallet address is already connected to another account.",
        409
      );
    }
    user.walletAddress = address;
  } else {
    const hasRealEmail = Boolean(user.email && !user.email.endsWith("@wallet.consinzo.local"));
    if (!hasRealEmail && !user.phone) {
      throw new ConsinzoError(
        "CANNOT_UNLINK_LAST_AUTH",
        "Add an email address before disconnecting your only wallet sign-in.",
        400
      );
    }
    user.walletAddress = undefined;
  }
  writeDb(db);
  await maybeAwardSocialConnector(userId);
  return address;
}

export async function getUserPasswordHashLocal(userId: string): Promise<string | null> {
  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  return user?.passwordHash ?? null;
}

export async function setAccountPassword(
  userId: string,
  newPasswordPlain: string,
  newPasswordHash: string
): Promise<void> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      password: newPasswordPlain,
    });
    if (error) {
      throw new ConsinzoError("PASSWORD_UPDATE_FAILED", error.message, 400);
    }
    return;
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  user.passwordHash = newPasswordHash;
  writeDb(db);
}

export async function maybeAwardSocialConnector(userId: string) {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: p } = await supabase
      .from("profiles")
      .select("bio, github_url, wallet_address")
      .eq("id", userId)
      .maybeSingle();
    if (p?.bio && (p.github_url || p.wallet_address)) {
      await supabase.from("user_achievements").upsert(
        { user_id: userId, achievement_id: "social-connector" },
        { onConflict: "user_id,achievement_id" }
      );
    }
    return;
  }

  const db = readDb();
  const u = db.users.find((x) => x.id === userId);
  if (
    u?.bio &&
    (u.githubUrl || u.walletAddress) &&
    !db.achievements.some((a) => a.userId === userId && a.achievementId === "social-connector")
  ) {
    db.achievements.push({
      userId,
      achievementId: "social-connector",
      awardedAt: new Date().toISOString(),
    });
    writeDb(db);
  }
}

/**
 * Runs `search_profiles`. A trailing handle extension ("alice.eth") is matched on the handle
 * part, with profiles carrying that extension listed first. Returns null when the function
 * is not installed.
 */
async function searchProfilesRpc(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdminClient>>,
  cleaned: string,
  limit: number
): Promise<SearchableProfile[] | null> {
  const dotIdx = cleaned.indexOf(".");
  const ext = dotIdx >= 0 ? cleaned.slice(dotIdx).toLowerCase() : "";
  const base = (dotIdx > 0 ? cleaned.slice(0, dotIdx) : dotIdx === 0 ? "" : cleaned).slice(0, 64);

  const { data, error } = await supabase.rpc("search_profiles", {
    p_query: base,
    p_limit: ext ? Math.min(limit * 3, 50) : limit,
  });
  if (error) return null;

  let rows = ((data as Array<Record<string, unknown>> | null) ?? []).map((p) => ({
    username: String(p.username ?? ""),
    handleExtension: String(p.handle_extension ?? ""),
    displayName: String(p.display_name ?? p.username ?? ""),
    avatarUrl: leaderboardAvatar(p.avatar_url),
    city: String(p.city ?? ""),
    country: String(p.country ?? ""),
    walletAddress: p.wallet_address ? String(p.wallet_address) : undefined,
    totalPoints: Number(p.total_points ?? 0),
    challengesCompleted: Number(p.challenges_completed ?? 0),
  }));
  if (ext) {
    // Stable partition: same-extension profiles first, database ranking kept within each group.
    rows = [
      ...rows.filter((r) => r.handleExtension.toLowerCase() === ext),
      ...rows.filter((r) => r.handleExtension.toLowerCase() !== ext),
    ];
  }
  return rows.slice(0, limit);
}

export async function searchDeveloperProfiles(
  rawQuery: string,
  limit = 10
): Promise<SearchableProfile[]> {
  const cleaned = rawQuery.trim().replace(/^@+/, "");
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();

  const mapSupabaseRows = (rows: Array<Record<string, unknown>> | null): SearchableProfile[] =>
    (rows ?? []).filter((p) => p.is_private !== true).map((p) => ({
      username: String(p.username ?? ""),
      handleExtension: String(p.handle_extension ?? ""),
      displayName: String(p.display_name ?? p.username ?? ""),
      avatarUrl: leaderboardAvatar(p.avatar_url),
      city: String(p.city ?? ""),
      country: String(p.country ?? ""),
      walletAddress: p.wallet_address ? String(p.wallet_address) : undefined,
      totalPoints: Number(p.total_points ?? 0),
      challengesCompleted: Number(p.challenges_completed ?? 0),
    }));

  const enrichMissingSchemaExtensions = async (
    rawRows: Array<Record<string, unknown>> | null,
    targets: SearchableProfile[]
  ): Promise<SearchableProfile[]> => {
    if (!supabase || !rawRows || rawRows.length === 0 || targets.length === 0) return targets;
    const missingSchemaExtension = !Object.prototype.hasOwnProperty.call(
      rawRows[0]!,
      "handle_extension"
    );
    if (!missingSchemaExtension) return targets;

    const idByUser = new Map<string, string>();
    for (const r of rawRows) {
      if (typeof r.username === "string" && typeof r.id === "string") {
        idByUser.set(r.username, r.id);
      }
    }
    await Promise.all(
      targets.map(async (item) => {
        const uid = idByUser.get(item.username);
        if (!uid) return;
        try {
          const { data: authRes } = await supabase.auth.admin.getUserById(uid);
          const meta = (authRes?.user?.user_metadata ?? {}) as Record<string, unknown>;
          if (!item.handleExtension && typeof meta.handle_extension === "string") {
            item.handleExtension = meta.handle_extension;
          }
          if (!item.city && typeof meta.city === "string") item.city = meta.city;
          if (!item.country && typeof meta.country === "string") item.country = meta.country;
        } catch {
          /* ignore metadata lookup error */
        }
      })
    );
    return targets;
  };

  if (env.isSupabaseConfigured && supabase) {
    // Preferred: one ranked, index-backed call (migration 0013) that returns only the rows
    // shown. The multi-query path below remains for databases without the function.
    const viaRpc = await searchProfilesRpc(supabase, cleaned, limit);
    if (viaRpc) return viaRpc;

    if (!cleaned) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .order("total_points", { ascending: false })
        .limit(limit);
      const raw = (data as Array<Record<string, unknown>> | null) ?? null;
      return enrichMissingSchemaExtensions(raw, mapSupabaseRows(raw));
    }

    const safeToken = cleaned.replace(/[%_,()]/g, "").trim();
    const compactToken = safeToken.replace(/[^a-zA-Z0-9]/g, "");
    const dotIdx = safeToken.indexOf(".");
    const basePart = dotIdx > 0 ? safeToken.slice(0, dotIdx) : "";
    const extPart = dotIdx >= 0 ? safeToken.slice(dotIdx) : "";
    const firstWord = safeToken.split(/\s+/)[0] ?? "";

    const filters = new Set<string>([
      `username.ilike.%${safeToken}%`,
      `display_name.ilike.%${safeToken}%`,
      `wallet_address.ilike.%${safeToken}%`,
      `handle_extension.ilike.%${safeToken}%`,
    ]);
    if (compactToken && compactToken !== safeToken) {
      filters.add(`username.ilike.%${compactToken}%`);
    }
    if (basePart) {
      filters.add(`username.ilike.%${basePart}%`);
      filters.add(`display_name.ilike.%${basePart}%`);
    }
    if (extPart) {
      filters.add(`handle_extension.ilike.%${extPart}%`);
    }
    if (firstWord && firstWord.length >= 2 && firstWord !== safeToken) {
      filters.add(`username.ilike.%${firstWord}%`);
      filters.add(`display_name.ilike.%${firstWord}%`);
    }

    const orExpr = Array.from(filters).join(",");
    let { data, error } = await supabase
      .from("profiles")
      .select("*")
      .or(orExpr)
      .order("total_points", { ascending: false })
      .limit(Math.max(limit * 4, 40));

    if (error) {
      // Fallback safely to guaranteed base 0001 columns (username + display_name) when 0003/0008/0009 aren't migrated
      const baseTokens = Array.from(
        new Set(
          [safeToken, compactToken, basePart, firstWord].filter((token) => token.length > 0)
        )
      );
      const fbFilters = (baseTokens.length > 0 ? baseTokens : [safeToken])
        .flatMap((token) => [`username.ilike.%${token}%`, `display_name.ilike.%${token}%`])
        .join(",");
      const fb = await supabase
        .from("profiles")
        .select("*")
        .or(fbFilters)
        .order("total_points", { ascending: false })
        .limit(Math.max(limit * 4, 40));
      data = fb.data as typeof data;
      error = fb.error;
    }

    let mapped = mapSupabaseRows(data as Array<Record<string, unknown>> | null);

    // If strict SQL filter missed close fuzzy matches (e.g. typo or partial handle) or query failed, pull top candidates for Trie & fuzzy ranking
    if (error || mapped.length === 0) {
      const fallbackTop = await supabase
        .from("profiles")
        .select("*")
        .order("total_points", { ascending: false })
        .limit(200);
      data = fallbackTop.data as typeof data;
      mapped = mapSupabaseRows(fallbackTop.data as Array<Record<string, unknown>> | null);
    }

    const rawRows = (data as Array<Record<string, unknown>> | null) ?? [];
    if (rawRows.length > 0 && rawRows.length <= 25) {
      await enrichMissingSchemaExtensions(rawRows, mapped);
      return new ProfileSearchEngine(mapped).search(rawQuery, limit);
    }

    const ranked = new ProfileSearchEngine(mapped).search(rawQuery, limit);
    return enrichMissingSchemaExtensions(rawRows, ranked);
  }

  const db = readDb();
  const mapped: SearchableProfile[] = db.users.filter((u) => !u.isPrivate).map((u) => ({
    username: u.username,
    handleExtension: u.handleExtension ?? "",
    displayName: u.displayName,
    avatarUrl: u.avatarUrl ?? "",
    city: u.city ?? "",
    country: u.country ?? "",
    walletAddress: u.walletAddress,
    totalPoints: u.totalPoints,
    challengesCompleted: u.challengesCompleted,
  }));
  return new ProfileSearchEngine(mapped).search(rawQuery, limit);
}

export async function countRecentSubmissions(userId: string, sinceIso: string): Promise<number> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { count } = await supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", sinceIso);
    return count ?? 0;
  }

  const db = readDb();
  const sinceMs = new Date(sinceIso).getTime();
  return db.submissions.filter(
    (s) => s.userId === userId && new Date(s.createdAt).getTime() >= sinceMs
  ).length;
}

export async function listUserSubmissions(
  userId: string,
  challengeSlug?: string
): Promise<StoredSubmission[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    let query = supabase
      .from("submissions")
      .select(
        "id, user_id, execution_mode, status, score, passed, created_at, challenges!inner(slug, max_points), execution_results(*), test_results(*), execution_logs(sanitized_logs)"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (challengeSlug) {
      query = query.eq("challenges.slug", challengeSlug);
    }

    const { data } = await query;
    return (data ?? []).map((row: Record<string, unknown>) => {
      const chal = (Array.isArray(row.challenges) ? row.challenges[0] : row.challenges) as
        | { slug?: string; max_points?: number }
        | undefined;
      const execRes = (
        Array.isArray(row.execution_results) ? row.execution_results[0] : row.execution_results
      ) as Record<string, unknown> | undefined;
      const logRec = (
        Array.isArray(row.execution_logs) ? row.execution_logs[0] : row.execution_logs
      ) as { sanitized_logs?: string[] } | undefined;
      const tests = (row.test_results as Array<Record<string, unknown>> | undefined) ?? [];

      return {
        id: String(row.id),
        userId: String(row.user_id),
        challengeSlug: chal?.slug ?? challengeSlug ?? "",
        executionMode: row.execution_mode as ExecutionMode,
        runnerName: "solc-ethereumjs-evm",
        compilerVersion: String(execRes?.compiler_version ?? "0.8.28"),
        status: row.status as SubmissionStatus,
        compiled: Boolean(execRes?.compiled ?? true),
        score: Number(row.score ?? 0),
        maxPoints: Number(chal?.max_points ?? 100),
        passed: Boolean(row.passed),
        durationMs: Number(execRes?.duration_ms ?? 0),
        averageGasUsed: execRes?.average_gas_used ? Number(execRes.average_gas_used) : undefined,
        scoringBreakdown: (execRes?.scoring_breakdown as Record<string, unknown>) ?? {},
        publicTests: tests
          .filter((t) => t.suite === "public")
          .map((t) => ({
            name: String(t.test_name),
            contract: String(t.contract_name),
            passed: Boolean(t.passed),
            gasUsed: t.gas_used ? Number(t.gas_used) : undefined,
            durationMs: Number(t.duration_ms ?? 0),
            reason: t.reason ? String(t.reason) : undefined,
          })),
        hiddenSummary: execRes
          ? {
              evaluated: Boolean(execRes.hidden_evaluated),
              total: Number(execRes.hidden_total_count ?? 0),
              passed: Number(execRes.hidden_passed_count ?? 0),
              failed:
                Number(execRes.hidden_total_count ?? 0) - Number(execRes.hidden_passed_count ?? 0),
            }
          : undefined,
        sanitizedLogs: logRec?.sanitized_logs ?? [],
        createdAt: String(row.created_at),
      };
    });
  }

  const db = readDb();
  let items = db.submissions.filter((s) => s.userId === userId);
  if (challengeSlug) {
    items = items.filter((s) => s.challengeSlug === challengeSlug);
  }
  return items.slice(0, 50);
}

export async function saveEvaluatedSubmission(
  submission: StoredSubmission,
  options: { isSecurityMission: boolean; unlockPolicy: string }
): Promise<void> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const challengeId = await resolveSupabaseChallengeId(submission.challengeSlug);
    if (!challengeId) {
      throw new ConsinzoError(
        "CHALLENGE_SYNC_ERROR",
        "Your solution was evaluated, but this challenge is not set up for saving results yet. The team has been notified. Please try again later.",
        503
      );
    }

    // The submission row comes first: every other row points at it.
    const { error: submissionError } = await supabase.from("submissions").insert({
      id: submission.id,
      user_id: submission.userId,
      challenge_id: challengeId,
      execution_mode: submission.executionMode,
      status: submission.status,
      score: submission.score,
      passed: submission.passed,
      created_at: submission.createdAt,
      completed_at: submission.createdAt,
    });
    if (submissionError) {
      logChallengeSync("submission_insert", submission.challengeSlug, submissionError);
      throw new ConsinzoError(
        "SUBMISSION_SAVE_FAILED",
        "Your solution was evaluated, but the result could not be saved. Please submit again in a moment.",
        503
      );
    }

    if (submission.fingerprint) {
      try {
        await supabase
          .from("submissions")
          .update({ fingerprint: submission.fingerprint })
          .eq("id", submission.id);
      } catch {
        // Non-fatal if migration 0016 hasn't been applied yet
      }
    }

    // Detail rows and the reads needed for scoring are independent: one round trip, not seven.
    const [execInsert, testInsert, logInsert, prevRes, unlockRes, profileRes] = await Promise.all([
      supabase.from("execution_results").insert({
        submission_id: submission.id,
        compiled: submission.compiled,
        compiler_version: submission.compilerVersion,
        duration_ms: submission.durationMs,
        average_gas_used: submission.averageGasUsed ?? null,
        scoring_breakdown: submission.scoringBreakdown,
        hidden_evaluated: Boolean(submission.hiddenSummary?.evaluated),
        hidden_passed_count: submission.hiddenSummary?.passed ?? 0,
        hidden_total_count: submission.hiddenSummary?.total ?? 0,
      }),
      submission.publicTests.length > 0
        ? supabase.from("test_results").insert(
            submission.publicTests.map((t) => ({
              submission_id: submission.id,
              suite: "public",
              test_name: t.name,
              contract_name: t.contract,
              passed: t.passed,
              gas_used: t.gasUsed ?? null,
              duration_ms: t.durationMs,
              reason: t.reason ?? null,
            }))
          )
        : Promise.resolve({ error: null }),
      supabase.from("execution_logs").insert({
        submission_id: submission.id,
        sanitized_logs: submission.sanitizedLogs,
        truncated: false,
      }),
      supabase
        .from("submissions")
        .select("id, score, passed")
        .eq("user_id", submission.userId)
        .eq("challenge_id", challengeId)
        .neq("id", submission.id),
      supabase
        .from("challenge_unlocks")
        .select("solution_unlocked, unlocked_reason")
        .eq("user_id", submission.userId)
        .eq("challenge_id", challengeId)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("total_points, challenges_completed, security_missions_completed")
        .eq("id", submission.userId)
        .maybeSingle(),
    ]);
    for (const [step, res] of [
      ["execution_results_insert", execInsert],
      ["test_results_insert", testInsert],
      ["execution_logs_insert", logInsert],
    ] as const) {
      if (res.error) logChallengeSync(step, submission.challengeSlug, res.error);
    }
    const prevPassedSubs = prevRes.data;
    const existingUnlock = unlockRes.data;
    const profile = profileRes.data;

    const previouslyPassed = (prevPassedSubs ?? []).some((s) => s.passed);
    const previousBest = (prevPassedSubs ?? []).reduce(
      (max, s) => Math.max(max, Number(s.score ?? 0)),
      0
    );
    const totalAttempts = (prevPassedSubs?.length ?? 0) + 1;

    const shouldUnlock =
      submission.passed ||
      (options.unlockPolicy === "after_3_attempts" && totalAttempts >= 3);

    await supabase.from("challenge_unlocks").upsert(
      {
        user_id: submission.userId,
        challenge_id: challengeId,
        solution_unlocked: Boolean(existingUnlock?.solution_unlocked) || shouldUnlock,
        // A pass always wins. Otherwise keep how the solution was opened before (a later
        // failed attempt must not erase "passed" or a spent "credit").
        unlocked_reason: submission.passed
          ? "passed"
          : (existingUnlock?.unlocked_reason ?? (shouldUnlock ? "after_3_attempts" : null)),
      },
      { onConflict: "user_id,challenge_id" }
    );

    let nextPoints = Number(profile?.total_points ?? 0);
    let nextCompleted = Number(profile?.challenges_completed ?? 0);
    let nextSec = Number(profile?.security_missions_completed ?? 0);

    if (profile) {
      nextPoints =
        submission.score > previousBest
          ? Math.round(nextPoints + (submission.score - previousBest))
          : nextPoints;
      nextCompleted =
        submission.passed && !previouslyPassed ? nextCompleted + 1 : nextCompleted;
      nextSec =
        submission.passed && !previouslyPassed && options.isSecurityMission
          ? nextSec + 1
          : nextSec;

      await supabase
        .from("profiles")
        .update({
          total_points: nextPoints,
          challenges_completed: nextCompleted,
          security_missions_completed: nextSec,
          updated_at: new Date().toISOString(),
        })
        .eq("id", submission.userId);
    }

    if (submission.passed) {
      const { data: userPassedRows } = await supabase
        .from("submissions")
        .select("created_at, challenges!inner(slug)")
        .eq("user_id", submission.userId)
        .eq("passed", true);

      const passedSlugs = new Set<string>([submission.challengeSlug]);
      const passedDates: string[] = [submission.createdAt];
      for (const r of (userPassedRows ?? []) as Array<Record<string, unknown>>) {
        const ch = (Array.isArray(r.challenges) ? r.challenges[0] : r.challenges) as
          | { slug?: string }
          | undefined;
        if (ch?.slug) passedSlugs.add(ch.slug);
        if (r.created_at) passedDates.push(String(r.created_at));
      }
      const streak = computeStreakStats(passedDates);
      const badgeIds = collectMilestoneBadgeIds({
        passedSlugs,
        isSecurityMission: options.isSecurityMission,
        totalAttempts,
        score: submission.score,
        totalPoints: nextPoints,
        challengesCompleted: nextCompleted,
        securityMissionsCompleted: nextSec,
        streakLongestDays: streak.longestDays,
      });

      await supabase.from("achievements").upsert(
        badgeIds.map((id) => {
          const meta = getAchievementMeta(id);
          return {
            id: meta.id,
            title: meta.title,
            description: meta.description,
            criteria_type: `server_verified_${meta.rarity.toLowerCase()}`,
          };
        }),
        { onConflict: "id" }
      );

      await supabase.from("user_achievements").upsert(
        badgeIds.map((achievementId) => ({
          user_id: submission.userId,
          achievement_id: achievementId,
          submission_id: submission.id,
        })),
        { onConflict: "user_id,achievement_id" }
      );
    }

    // Update active Supabase contest_scores if user is registered in an active published contest containing this challenge
    const nowIso = submission.createdAt;
    const { data: userEntries } = await supabase
      .from("contest_entries")
      .select(
        "contest_id, team_id, contests(id, status, scoring_method, fair_play, starts_at, ends_at, contest_challenges(challenge_id))"
      )
      .eq("user_id", submission.userId);

    for (const entry of userEntries ?? []) {
      const c = (Array.isArray(entry.contests) ? entry.contests[0] : entry.contests) as
        | {
            id?: string;
            status?: string;
            scoring_method?: string;
            fair_play?: Partial<ContestFairPlayConfig> | null;
            starts_at?: string;
            ends_at?: string;
            contest_challenges?: Array<{ challenge_id?: string }>;
          }
        | undefined;
      if (!c?.id || !c.starts_at || !c.ends_at) continue;
      if ((c.status ?? "published") !== "published") continue;
      if (nowIso < String(c.starts_at) || nowIso > String(c.ends_at)) continue;

      const contestChallengeIds = (c.contest_challenges ?? [])
        .map((cc) => cc.challenge_id)
        .filter((id): id is string => Boolean(id));
      if (!contestChallengeIds.includes(challengeId)) continue;

      const { data: existingContestScore } = await supabase
        .from("contest_scores")
        .select("last_accepted_at, is_disqualified")
        .eq("contest_id", c.id)
        .eq("user_id", submission.userId)
        .maybeSingle();

      if (existingContestScore?.is_disqualified) {
        continue;
      }

      // Fair window isolation: strictly count submissions submitted inside [starts_at, ends_at]
      const { data: userContestSubs } = await supabase
        .from("submissions")
        .select("challenge_id, score, passed, created_at")
        .eq("user_id", submission.userId)
        .in("challenge_id", contestChallengeIds)
        .gte("created_at", String(c.starts_at))
        .lte("created_at", String(c.ends_at))
        .order("created_at", { ascending: true });

      const bestByChallenge = new Map<string, number>();
      const subsByChallenge = new Map<string, Array<{ passed: boolean; created_at: string }>>();
      for (const s of userContestSubs ?? []) {
        const cid = String(s.challenge_id);
        bestByChallenge.set(cid, Math.max(bestByChallenge.get(cid) ?? 0, Number(s.score ?? 0)));
        const list = subsByChallenge.get(cid) ?? [];
        list.push({ passed: Boolean(s.passed), created_at: String(s.created_at) });
        subsByChallenge.set(cid, list);
      }

      let solvedCount = 0;
      let penaltyMinutes = 0;
      for (const list of subsByChallenge.values()) {
        const firstPassIdx = list.findIndex((item) => item.passed);
        if (firstPassIdx >= 0) {
          solvedCount += 1;
          penaltyMinutes += computeIcpcPenaltyMinutes(
            String(c.starts_at),
            list[firstPassIdx]!.created_at,
            firstPassIdx
          );
        }
      }
      const totalScore = Array.from(bestByChallenge.values()).reduce((sum, v) => sum + v, 0);

      await supabase.from("contest_scores").upsert(
        {
          contest_id: c.id,
          user_id: submission.userId,
          total_score: totalScore,
          last_accepted_at: submission.passed
            ? nowIso
            : (existingContestScore?.last_accepted_at ?? nowIso),
        },
        { onConflict: "contest_id,user_id" }
      );
      try {
        await supabase
          .from("contest_scores")
          .update({ solved_count: solvedCount, penalty_minutes: penaltyMinutes })
          .eq("contest_id", c.id)
          .eq("user_id", submission.userId);
      } catch {
        // Non-fatal if migration 0016 columns aren't created yet
      }

      // Automated anti-plagiarism comparison against non-teammate entrants on same challenge
      const fairPlay = normalizeFairPlayConfig(c.fair_play);
      if (fairPlay.plagiarismCheckEnabled && submission.fingerprint && submission.score > 0) {
        try {
          const myTeamId = entry.team_id ? String(entry.team_id) : null;
          const { data: contestEntries } = await supabase
            .from("contest_entries")
            .select("user_id, team_id")
            .eq("contest_id", c.id);
          const peerIds = (contestEntries ?? [])
            .filter(
              (pe: { user_id: string; team_id: string | null }) =>
                pe.user_id !== submission.userId && (!myTeamId || pe.team_id !== myTeamId)
            )
            .map((pe: { user_id: string }) => pe.user_id);

          if (peerIds.length > 0) {
            const { data: peerSubs } = await supabase
              .from("submissions")
              .select("id, user_id, score, fingerprint, created_at")
              .eq("challenge_id", challengeId)
              .in("user_id", peerIds)
              .gt("score", 0)
              .gte("created_at", String(c.starts_at))
              .lte("created_at", String(c.ends_at));

            for (const pSub of peerSubs ?? []) {
              if (!pSub.fingerprint) continue;
              const cmp = compareCodeFingerprints(
                submission.fingerprint,
                pSub.fingerprint as SubmissionCodeFingerprint
              );
              const sev = classifyPlagiarismSeverity(
                cmp.similarityPercent,
                fairPlay.similarityThreshold
              );
              if (!sev) continue;
              const isPeerEarlier = String(pSub.created_at) <= nowIso;
              await supabase.from("contest_plagiarism_flags").insert({
                contest_id: c.id,
                challenge_slug: submission.challengeSlug,
                user_a_id: isPeerEarlier ? String(pSub.user_id) : submission.userId,
                user_b_id: isPeerEarlier ? submission.userId : String(pSub.user_id),
                submission_a_id: isPeerEarlier ? String(pSub.id) : submission.id,
                submission_b_id: isPeerEarlier ? submission.id : String(pSub.id),
                similarity_percent: cmp.similarityPercent,
                exact_normalized_match: cmp.exactNormalizedMatch,
                shared_hashes: cmp.sharedHashes,
                severity: sev,
                status: "pending_review",
                reason: `${cmp.similarityPercent}% structural code fingerprint match (${cmp.sharedHashes} shared hashes).`,
              });
            }
          }
        } catch {
          // Non-fatal if migration 0016 hasn't been applied yet
        }
      }

      if (submission.score > 0) {
        await supabase.from("user_achievements").upsert(
          {
            user_id: submission.userId,
            achievement_id: "contest-competitor",
            submission_id: submission.id,
          },
          { onConflict: "user_id,achievement_id" }
        );
      }
    }
    return;
  }

  // Local file-backed fallback
  const db = readDb();
  db.submissions.unshift(submission);

  let unlock = db.unlocks.find(
    (u) => u.userId === submission.userId && u.challengeSlug === submission.challengeSlug
  );
  const previouslyPassed = Boolean(unlock?.passed);
  const previousBest = unlock?.bestScore ?? 0;

  if (!unlock) {
    unlock = {
      userId: submission.userId,
      challengeSlug: submission.challengeSlug,
      passed: submission.passed,
      attempts: 1,
      bestScore: submission.score,
      solutionUnlocked: submission.passed,
      unlockedAt: submission.passed ? submission.createdAt : undefined,
    };
    db.unlocks.push(unlock);
  } else {
    unlock.attempts += 1;
    if (submission.score > unlock.bestScore) {
      unlock.bestScore = submission.score;
    }
    if (submission.passed && !unlock.passed) {
      unlock.passed = true;
      unlock.solutionUnlocked = true;
      // Solved it after all: the credit spent on this solution comes back.
      delete unlock.unlockedWith;
      unlock.unlockedAt = submission.createdAt;
    }
    if (
      options.unlockPolicy === "after_3_attempts" &&
      unlock.attempts >= 3 &&
      !unlock.solutionUnlocked
    ) {
      unlock.solutionUnlocked = true;
      unlock.unlockedAt = submission.createdAt;
    }
  }

  const user = db.users.find((u) => u.id === submission.userId);
  if (user) {
    if (submission.score > previousBest) {
      user.totalPoints =
        Math.round((user.totalPoints + (submission.score - previousBest)) * 100) / 100;
    }
    if (submission.passed && !previouslyPassed) {
      user.challengesCompleted += 1;
      if (options.isSecurityMission) {
        user.securityMissionsCompleted += 1;
      }
    }

    if (submission.passed) {
      const award = (achievementId: string) => {
        if (
          !db.achievements.some(
            (a) => a.userId === user.id && a.achievementId === achievementId
          )
        ) {
          db.achievements.push({
            userId: user.id,
            achievementId,
            awardedAt: submission.createdAt,
          });
        }
      };

      const passedSlugs = new Set(
        db.unlocks.filter((u) => u.userId === user.id && u.passed).map((u) => u.challengeSlug)
      );
      const passedDates = db.submissions
        .filter((s) => s.userId === user.id && s.passed)
        .map((s) => s.createdAt);
      const streak = computeStreakStats(passedDates);
      const badgeIds = collectMilestoneBadgeIds({
        passedSlugs,
        isSecurityMission: options.isSecurityMission,
        totalAttempts: unlock.attempts,
        score: submission.score,
        totalPoints: user.totalPoints,
        challengesCompleted: user.challengesCompleted,
        securityMissionsCompleted: user.securityMissionsCompleted,
        streakLongestDays: streak.longestDays,
      });
      for (const badgeId of badgeIds) {
        award(badgeId);
      }
    }

    // Update active contest_scores strictly from within-window submissions & scan for plagiarism
    const nowIso = submission.createdAt;
    for (const contest of db.contests) {
      if (
        contest.registeredUserIds.includes(user.id) &&
        contest.challengeSlugs.includes(submission.challengeSlug) &&
        isContestActiveWindow(contest, nowIso)
      ) {
        recalculateLocalUserContestScore(db, contest, user.id);
        scanContestSubmissionForPlagiarismLocal(db, contest, submission);

        const updatedScore = db.contestScores.find(
          (cs) => cs.contestSlug === contest.slug && cs.userId === user.id
        );
        if (
          updatedScore &&
          updatedScore.totalScore > 0 &&
          !updatedScore.isDisqualified &&
          !db.achievements.some(
            (a) => a.userId === user.id && a.achievementId === "contest-competitor"
          )
        ) {
          db.achievements.push({
            userId: user.id,
            achievementId: "contest-competitor",
            awardedAt: nowIso,
          });
        }
      }
    }
  }

  writeDb(db);
}

export interface SolutionCredits {
  /** One per challenge the developer passed themselves. */
  earned: number;
  /** Solutions of still-unsolved challenges opened with a credit. */
  spent: number;
  available: number;
}

/**
 * Solve one, unlock one: every challenge a developer passes earns a credit that opens the
 * reference solution of one other challenge. Passing that challenge later returns the credit.
 */
export async function getSolutionCredits(userId: string): Promise<SolutionCredits> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  let earned: number;
  let spent: number;
  if (env.isSupabaseConfigured && supabase) {
    const [{ data: profile }, { count }] = await Promise.all([
      supabase.from("profiles").select("challenges_completed").eq("id", userId).maybeSingle(),
      supabase
        .from("challenge_unlocks")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("unlocked_reason", "credit"),
    ]);
    earned = Number(profile?.challenges_completed) || 0;
    spent = count ?? 0;
  } else {
    const mine = readDb().unlocks.filter((u) => u.userId === userId);
    earned = mine.filter((u) => u.passed).length;
    spent = mine.filter((u) => u.unlockedWith === "credit" && !u.passed).length;
  }
  return { earned, spent, available: Math.max(0, earned - spent) };
}

export interface ActiveContestProctoringStatus {
  proctored: boolean;
  blockCopyPaste: boolean;
  lockSolutions: boolean;
  contestSlug: string | null;
  contestTitle: string | null;
}

export async function findActiveContestProctoring(
  userId: string | null | undefined,
  challengeSlug: string
): Promise<ActiveContestProctoringStatus> {
  if (!userId) {
    return {
      proctored: false,
      blockCopyPaste: false,
      lockSolutions: false,
      contestSlug: null,
      contestTitle: null,
    };
  }
  const activeContests = await listContestsWithCounts();
  const nowIso = new Date().toISOString();
  const activeContest = activeContests.find(
    (c) =>
      isContestActiveWindow(c, nowIso) &&
      c.registeredUserIds.includes(userId) &&
      c.challengeSlugs.includes(challengeSlug)
  );
  if (!activeContest) {
    return {
      proctored: false,
      blockCopyPaste: false,
      lockSolutions: false,
      contestSlug: null,
      contestTitle: null,
    };
  }
  const fairPlay = normalizeFairPlayConfig(activeContest.fairPlay);
  return {
    proctored: true,
    blockCopyPaste: fairPlay.blockCopyPaste ?? true,
    lockSolutions: fairPlay.lockSolutionsDuringContest,
    contestSlug: activeContest.slug,
    contestTitle: activeContest.title,
  };
}

export async function findActiveContestLockForSolution(
  userId: string,
  challengeSlug: string
): Promise<string | null> {
  const status = await findActiveContestProctoring(userId, challengeSlug);
  return status.proctored && status.lockSolutions ? status.contestTitle : null;
}

/** Opens one challenge's solution with a credit. Throws when there is none to spend. */
export async function unlockSolutionWithCredit(
  userId: string,
  challengeSlug: string
): Promise<SolutionCredits> {
  if (await isSolutionUnlockedForUser(userId, challengeSlug)) return getSolutionCredits(userId);

  const lockingTitle = await findActiveContestLockForSolution(userId, challengeSlug);
  if (lockingTitle) {
    throw new ConsinzoError(
      "CONTEST_SOLUTION_LOCKED",
      `Reference solutions are locked while "${lockingTitle}" is running.`,
      403
    );
  }

  const credits = await getSolutionCredits(userId);
  if (credits.available < 1) {
    throw new ConsinzoError(
      "NO_SOLUTION_CREDITS",
      "You have no solution credits. Pass any challenge yourself to earn one.",
      403
    );
  }

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const challengeId = await resolveSupabaseChallengeId(challengeSlug);
    if (!challengeId) throw new ConsinzoError("NOT_FOUND", "Challenge not found.", 404);
    const { error } = await supabase.from("challenge_unlocks").upsert(
      {
        user_id: userId,
        challenge_id: challengeId,
        solution_unlocked: true,
        unlocked_reason: "credit",
      },
      { onConflict: "user_id,challenge_id" }
    );
    if (error) throw new Error(`challenge_unlocks upsert failed: ${error.message}`);
  } else {
    const db = readDb();
    const now = new Date().toISOString();
    const existing = db.unlocks.find(
      (u) => u.userId === userId && u.challengeSlug === challengeSlug
    );
    if (existing) {
      existing.solutionUnlocked = true;
      existing.unlockedAt = now;
      existing.unlockedWith = "credit";
    } else {
      db.unlocks.push({
        userId,
        challengeSlug,
        passed: false,
        attempts: 0,
        bestScore: 0,
        solutionUnlocked: true,
        unlockedAt: now,
        unlockedWith: "credit",
      });
    }
    writeDb(db);
  }
  return { ...credits, spent: credits.spent + 1, available: credits.available - 1 };
}

export async function isSolutionUnlockedForUser(
  userId: string,
  challengeSlug: string
): Promise<boolean> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const challengeId = await resolveSupabaseChallengeId(challengeSlug);
    if (!challengeId) return false;
    const { data } = await supabase
      .from("challenge_unlocks")
      .select("solution_unlocked")
      .eq("user_id", userId)
      .eq("challenge_id", challengeId)
      .maybeSingle();
    return Boolean(data?.solution_unlocked);
  }

  const db = readDb();
  const unlock = db.unlocks.find(
    (u) => u.userId === userId && u.challengeSlug === challengeSlug
  );
  return Boolean(unlock?.solutionUnlocked);
}

export async function getUserDashboardState(userId: string): Promise<{
  unlocks: StoredUnlock[];
  achievements: Array<{ achievementId: string; awardedAt: string }>;
  bookmarks: string[];
  streak: StreakStats;
  activity: ActivityCalendar;
}> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const [{ data: unlockRows }, { data: achRows }, { data: bmRows }, { data: subDateRows }] =
      await Promise.all([
        supabase
          .from("challenge_unlocks")
          .select("solution_unlocked, unlocked_reason, unlocked_at, challenges(slug)")
          .eq("user_id", userId),
        supabase
          .from("user_achievements")
          .select("achievement_id, awarded_at")
          .eq("user_id", userId),
        supabase.from("bookmarks").select("challenges(slug)").eq("user_id", userId),
        supabase
          .from("submissions")
          .select("created_at")
          .eq("user_id", userId)
          .eq("passed", true),
      ]);

    const passDates = (subDateRows ?? []).map((s: Record<string, unknown>) =>
      String(s.created_at ?? "")
    );

    return {
      unlocks: (unlockRows ?? []).map((r: Record<string, unknown>) => {
        const chal = (Array.isArray(r.challenges) ? r.challenges[0] : r.challenges) as
          | { slug?: string }
          | undefined;
        return {
          userId,
          challengeSlug: chal?.slug ?? "",
          // A solution opened with a credit or after three tries is open, not solved.
          passed:
            Boolean(r.solution_unlocked) &&
            r.unlocked_reason !== "credit" &&
            r.unlocked_reason !== "after_3_attempts",
          attempts: 1,
          bestScore: 0,
          solutionUnlocked: Boolean(r.solution_unlocked),
          unlockedAt: r.unlocked_at ? String(r.unlocked_at) : undefined,
        };
      }),
      achievements: (achRows ?? []).map((a) => ({
        achievementId: String(a.achievement_id),
        awardedAt: String(a.awarded_at),
      })),
      bookmarks: (bmRows ?? [])
        .map((b: Record<string, unknown>) => {
          const chal = (Array.isArray(b.challenges) ? b.challenges[0] : b.challenges) as
            | { slug?: string }
            | undefined;
          return chal?.slug ?? "";
        })
        .filter(Boolean),
      streak: computeStreakStats(passDates),
      activity: buildActivityCalendar(passDates),
    };
  }

  const db = readDb();
  const localPassDates = db.submissions
    .filter((s) => s.userId === userId && s.passed)
    .map((s) => s.createdAt);
  return {
    unlocks: db.unlocks.filter((u) => u.userId === userId),
    achievements: db.achievements
      .filter((a) => a.userId === userId)
      .map((a) => ({ achievementId: a.achievementId, awardedAt: a.awardedAt })),
    bookmarks: db.bookmarks.filter((b) => b.userId === userId).map((b) => b.challengeSlug),
    streak: computeStreakStats(localPassDates),
    activity: buildActivityCalendar(localPassDates),
  };
}

export async function toggleBookmarkForUser(
  userId: string,
  challengeSlug: string
): Promise<boolean> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const challengeId = await resolveSupabaseChallengeId(challengeSlug);
    if (!challengeId) {
      throw new ConsinzoError("NOT_FOUND", "Challenge not found.", 404);
    }
    const { data: existing } = await supabase
      .from("bookmarks")
      .select("challenge_id")
      .eq("user_id", userId)
      .eq("challenge_id", challengeId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", userId)
        .eq("challenge_id", challengeId);
      return false;
    }
    await supabase.from("bookmarks").insert({ user_id: userId, challenge_id: challengeId });
    return true;
  }

  const db = readDb();
  const existingIdx = db.bookmarks.findIndex(
    (b) => b.userId === userId && b.challengeSlug === challengeSlug
  );
  if (existingIdx >= 0) {
    db.bookmarks.splice(existingIdx, 1);
    writeDb(db);
    return false;
  }
  db.bookmarks.push({ userId, challengeSlug, createdAt: new Date().toISOString() });
  writeDb(db);
  return true;
}

export type LeaderboardCategory =
  | "overall"
  | "security"
  | "coding"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly";

export interface LeaderboardEntry {
  username: string;
  displayName: string;
  avatarUrl: string;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const LEADERBOARD_WINDOW_MS: Partial<Record<LeaderboardCategory, number>> = {
  daily: DAY_MS,
  weekly: 7 * DAY_MS,
  monthly: 30 * DAY_MS,
  yearly: 365 * DAY_MS,
};
const LEADERBOARD_LIMIT = 50;

function leaderboardAvatar(raw: unknown): string {
  return typeof raw === "string" ? raw : "";
}

export interface LeaderboardStanding {
  /** 1-based place; developers with the same points share it. */
  rank: number;
  totalPoints: number;
  challengesCompleted: number;
  /** Everyone with an account, so "rank 12 of 340" can be shown even at zero points. */
  totalDevelopers: number;
}

/**
 * Where one developer stands for a category, including when they have no points yet: they
 * are then placed right behind everyone who has scored.
 */
/**
 * Rankings are read far more often than they change, so the ranked list and the developer
 * count are kept in memory for a short time. A warm server answers a leaderboard request
 * without touching the database at all.
 */
const LEADERBOARD_CACHE_MS = process.env.NODE_ENV === "test" ? 0 : 30_000;
const rankCache = new Map<LeaderboardCategory, { at: number; entries: Promise<LeaderboardEntry[]> }>();
let developerCountCache: { at: number; count: Promise<number> } | null = null;

function rankAllDevelopersCached(category: LeaderboardCategory): Promise<LeaderboardEntry[]> {
  const hit = rankCache.get(category);
  if (hit && Date.now() - hit.at < LEADERBOARD_CACHE_MS) return hit.entries;
  const entries = rankAllDevelopers(category);
  rankCache.set(category, { at: Date.now(), entries });
  // A failed load must not be served again from the cache.
  entries.catch(() => rankCache.delete(category));
  return entries;
}

function countDevelopersCached(): Promise<number> {
  if (developerCountCache && Date.now() - developerCountCache.at < LEADERBOARD_CACHE_MS) {
    return developerCountCache.count;
  }
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  const count =
    env.isSupabaseConfigured && supabase
      ? Promise.resolve(
          supabase.from("profiles").select("id", { count: "exact", head: true })
        ).then(({ count: n }) => n ?? 0)
      : Promise.resolve(readDb().users.length);
  developerCountCache = { at: Date.now(), count };
  count.catch(() => {
    developerCountCache = null;
  });
  return count;
}

/**
 * Where one developer stands for a category, including when they have no points yet: they
 * are then placed right behind everyone who has scored.
 */
export async function getLeaderboardStanding(
  category: LeaderboardCategory,
  username: string
): Promise<LeaderboardStanding> {
  const [entries, developers] = await Promise.all([
    rankAllDevelopersCached(category),
    countDevelopersCached(),
  ]);
  const mine = entries.find((e) => e.username === username);
  const points = mine?.totalPoints ?? 0;
  return {
    rank: entries.filter((e) => e.totalPoints > points).length + 1,
    totalPoints: points,
    challengesCompleted: mine?.challengesCompleted ?? 0,
    totalDevelopers: Math.max(developers, entries.length),
  };
}

export async function getLeaderboardEntries(
  category: LeaderboardCategory = "overall"
): Promise<LeaderboardEntry[]> {
  return (await rankAllDevelopersCached(category)).slice(0, LEADERBOARD_LIMIT);
}

/**
 * Standings built only from submissions that passed server-side evaluation. The time
 * windows (daily, weekly, monthly, yearly) count each challenge once, at its best score
 * inside the window, so re-submitting cannot inflate a total.
 */
async function rankAllDevelopers(category: LeaderboardCategory): Promise<LeaderboardEntry[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  const windowMs = LEADERBOARD_WINDOW_MS[category] ?? 0;
  const cutoffMs = windowMs > 0 ? Date.now() - windowMs : 0;

  if (env.isSupabaseConfigured && supabase) {
    if (cutoffMs > 0) {
      const { data: subs } = await supabase
        .from("submissions")
        .select("user_id, challenge_id, score")
        .eq("passed", true)
        .gte("created_at", new Date(cutoffMs).toISOString())
        .limit(10000);

      const bestByUser = new Map<string, Map<string, number>>();
      for (const s of subs ?? []) {
        const userId = String(s.user_id);
        const perChallenge = bestByUser.get(userId) ?? new Map<string, number>();
        const challengeId = String(s.challenge_id);
        perChallenge.set(challengeId, Math.max(perChallenge.get(challengeId) ?? 0, Number(s.score) || 0));
        bestByUser.set(userId, perChallenge);
      }
      if (bestByUser.size === 0) return [];

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url, security_missions_completed")
        .in("id", Array.from(bestByUser.keys()));

      return (profiles ?? [])
        .map((p) => {
          const perChallenge = bestByUser.get(String(p.id)) ?? new Map<string, number>();
          return {
            username: String(p.username),
            displayName: String(p.display_name ?? p.username),
            avatarUrl: leaderboardAvatar(p.avatar_url),
            totalPoints: Array.from(perChallenge.values()).reduce((a, b) => a + b, 0),
            challengesCompleted: perChallenge.size,
            securityMissionsCompleted: Number(p.security_missions_completed) || 0,
          };
        })
        .sort((a, b) => b.totalPoints - a.totalPoints || b.challengesCompleted - a.challengesCompleted);
    }

    const orderCol =
      category === "security"
        ? "security_missions_completed"
        : category === "coding"
          ? "challenges_completed"
          : "total_points";

    const { data } = await supabase
      .from("profiles")
      .select(
        "username, display_name, avatar_url, total_points, challenges_completed, security_missions_completed"
      )
      .gt("total_points", 0)
      .order(orderCol, { ascending: false })
      .order("total_points", { ascending: false })
      .limit(5000);

    return (data ?? []).map((u) => ({
      username: u.username,
      displayName: u.display_name,
      avatarUrl: leaderboardAvatar(u.avatar_url),
      totalPoints: u.total_points,
      challengesCompleted: u.challenges_completed,
      securityMissionsCompleted: u.security_missions_completed,
    }));
  }

  const db = readDb();

  return db.users
    .map((u) => {
      if (cutoffMs > 0) {
        const windowSubs = db.submissions.filter(
          (s) => s.userId === u.id && s.passed && new Date(s.createdAt).getTime() >= cutoffMs
        );
        const bestBySlug = new Map<string, number>();
        for (const s of windowSubs) {
          bestBySlug.set(s.challengeSlug, Math.max(bestBySlug.get(s.challengeSlug) ?? 0, s.score));
        }
        const windowPoints = Array.from(bestBySlug.values()).reduce((a, b) => a + b, 0);
        return {
          username: u.username,
          displayName: u.displayName,
          avatarUrl: leaderboardAvatar(u.avatarUrl),
          totalPoints: windowPoints,
          challengesCompleted: bestBySlug.size,
          securityMissionsCompleted: u.securityMissionsCompleted,
        };
      }
      return {
        username: u.username,
        displayName: u.displayName,
        avatarUrl: leaderboardAvatar(u.avatarUrl),
        totalPoints: u.totalPoints,
        challengesCompleted: u.challengesCompleted,
        securityMissionsCompleted: u.securityMissionsCompleted,
      };
    })
    // Standings list verified work only: nobody appears with nothing passed.
    .filter((e) => e.totalPoints > 0 || e.challengesCompleted > 0)
    .sort((a, b) => {
      if (category === "security") {
        return (
          b.securityMissionsCompleted - a.securityMissionsCompleted ||
          b.totalPoints - a.totalPoints
        );
      }
      if (category === "coding") {
        return b.challengesCompleted - a.challengesCompleted || b.totalPoints - a.totalPoints;
      }
      return b.totalPoints - a.totalPoints || b.challengesCompleted - a.challengesCompleted;
    });
}

export interface PublicDeveloperPortfolio {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  city: string;
  country: string;
  githubUrl: string;
  websiteUrl: string;
  xUrl: string;
  linkedinUrl: string;
  avatarUrl: string;
  handleExtension: string;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  streak: StreakStats;
  activity: ActivityCalendar;
  joinedAt: string;
  followersCount: number;
  followingCount: number;
  reactionCounts: Record<ProfileReactionKind, number>;
  isPrivate: boolean;
  /**
   * True when the profile is private and the viewer is not its owner. Only the identity
   * fields are populated; everything else is blank or zero.
   */
  restricted: boolean;
  completedChallenges: Array<{ slug: string; title: string; difficulty: string; category: string }>;
  achievements: Array<{ achievementId: string; awardedAt: string }>;
  contests: Array<{ slug: string; title: string }>;
}

function restrictedPortfolio(identity: {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  handleExtension: string;
  joinedAt: string;
}): PublicDeveloperPortfolio {
  return {
    ...identity,
    bio: "",
    city: "",
    country: "",
    githubUrl: "",
    websiteUrl: "",
    xUrl: "",
    linkedinUrl: "",
    totalPoints: 0,
    challengesCompleted: 0,
    securityMissionsCompleted: 0,
    streak: { currentDays: 0, longestDays: 0 },
    activity: emptyActivityCalendar(),
    followersCount: 0,
    followingCount: 0,
    reactionCounts: emptyReactionCounts(),
    isPrivate: true,
    restricted: true,
    completedChallenges: [],
    achievements: [],
    contests: [],
  };
}

/**
 * Portfolio for `/u/[username]`. A private profile is returned in full only when
 * `viewerUserId` is its owner; every other caller gets the identity-only restricted form.
 */
export async function getPublicDeveloperPortfolio(
  username: string,
  viewerUserId?: string
): Promise<PublicDeveloperPortfolio | null> {
  const norm = username.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,32}$/.test(norm)) return null;

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", norm)
      .maybeSingle();
    if (!profile) return null;

    const isPrivate = profile.is_private === true;
    if (isPrivate && viewerUserId !== profile.id) {
      return restrictedPortfolio({
        id: String(profile.id),
        username: profile.username,
        displayName: profile.display_name,
        avatarUrl: profile.avatar_url ?? "",
        handleExtension: profile.handle_extension ?? "",
        joinedAt: profile.created_at,
      });
    }

    const [{ data: unlockRows }, { data: achRows }, { data: entryRows }, { data: subDateRows }, social, authFallback] =
      await Promise.all([
        supabase
          .from("challenge_unlocks")
          .select("solution_unlocked, challenges(slug, title, difficulty, category_id)")
          .eq("user_id", profile.id)
          .eq("solution_unlocked", true),
        supabase
          .from("user_achievements")
          .select("achievement_id, awarded_at")
          .eq("user_id", profile.id),
        supabase
          .from("contest_entries")
          .select("contests(slug, title)")
          .eq("user_id", profile.id),
        supabase
          .from("submissions")
          .select("created_at")
          .eq("user_id", profile.id)
          .eq("passed", true),
        getProfileSocialGraph(profile.id, undefined, undefined, profile),
        profile.handle_extension === undefined
          ? supabase.auth.admin.getUserById(profile.id).catch(() => ({ data: { user: null } }))
          : Promise.resolve({ data: { user: null } }),
      ]);

    const authMeta = (authFallback?.data?.user?.user_metadata ?? {}) as Record<string, unknown>;

    const passDates = (subDateRows ?? []).map((s: Record<string, unknown>) =>
      String(s.created_at ?? "")
    );

    return {
      id: String(profile.id),
      username: profile.username,
      displayName: profile.display_name,
      bio: profile.bio ?? "",
      city: profile.city ?? (typeof authMeta.city === "string" ? authMeta.city : ""),
      country: profile.country ?? (typeof authMeta.country === "string" ? authMeta.country : ""),
      githubUrl: profile.github_url ?? "",
      websiteUrl: profile.website_url ?? "",
      xUrl: profile.x_url ?? (typeof authMeta.x_url === "string" ? authMeta.x_url : ""),
      linkedinUrl:
        profile.linkedin_url ??
        (typeof authMeta.linkedin_url === "string" ? authMeta.linkedin_url : ""),
      avatarUrl: profile.avatar_url ?? "",
      handleExtension:
        profile.handle_extension ??
        (typeof authMeta.handle_extension === "string" ? authMeta.handle_extension : ""),
      totalPoints: profile.total_points ?? 0,
      challengesCompleted: profile.challenges_completed ?? 0,
      securityMissionsCompleted: profile.security_missions_completed ?? 0,
      streak: computeStreakStats(passDates),
      activity: buildActivityCalendar(passDates),
      joinedAt: profile.created_at,
      followersCount: social.followersCount,
      followingCount: social.followingCount,
      reactionCounts: social.reactions.counts,
      isPrivate,
      restricted: false,
      completedChallenges: (unlockRows ?? []).map((r: Record<string, unknown>) => {
        const ch = (Array.isArray(r.challenges) ? r.challenges[0] : r.challenges) as
          | { slug?: string; title?: string; difficulty?: string; category_id?: string }
          | undefined;
        return {
          slug: ch?.slug ?? "",
          title: ch?.title ?? "",
          difficulty: ch?.difficulty ?? "",
          category: ch?.category_id ?? "",
        };
      }),
      achievements: (achRows ?? []).map((a) => ({
        achievementId: String(a.achievement_id),
        awardedAt: String(a.awarded_at),
      })),
      contests: (entryRows ?? []).map((e: Record<string, unknown>) => {
        const ct = (Array.isArray(e.contests) ? e.contests[0] : e.contests) as
          | { slug?: string; title?: string }
          | undefined;
        return { slug: ct?.slug ?? "", title: ct?.title ?? "" };
      }),
    };
  }

  const db = readDb();
  const user = db.users.find((u) => u.username === norm);
  if (!user) return null;

  if (user.isPrivate && viewerUserId !== user.id) {
    return restrictedPortfolio({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl ?? "",
      handleExtension: user.handleExtension ?? "",
      joinedAt: user.createdAt,
    });
  }

  const social = await getProfileSocialGraph(user.id);

  const passedSlugs = db.unlocks
    .filter((u) => u.userId === user.id && u.passed)
    .map((u) => u.challengeSlug);

  const completedChallenges = passedSlugs
    .map((slug) => getPublicChallengeBySlug(slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .map((c) => ({
      slug: c.manifest.slug,
      title: c.manifest.title,
      difficulty: c.manifest.difficulty,
      category: c.manifest.category,
    }));

  const userPassDates = db.submissions
    .filter((s) => s.userId === user.id && s.passed)
    .map((s) => s.createdAt);

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    city: user.city ?? "",
    country: user.country ?? "",
    githubUrl: user.githubUrl,
    websiteUrl: user.websiteUrl,
    xUrl: user.xUrl ?? "",
    linkedinUrl: user.linkedinUrl ?? "",
    avatarUrl: user.avatarUrl ?? "",
    handleExtension: user.handleExtension ?? "",
    totalPoints: user.totalPoints,
    challengesCompleted: user.challengesCompleted,
    securityMissionsCompleted: user.securityMissionsCompleted,
    streak: computeStreakStats(userPassDates),
    activity: buildActivityCalendar(userPassDates),
    joinedAt: user.createdAt,
    followersCount: social.followersCount,
    followingCount: social.followingCount,
    reactionCounts: social.reactions.counts,
    isPrivate: user.isPrivate === true,
    restricted: false,
    completedChallenges,
    achievements: db.achievements
      .filter((a) => a.userId === user.id)
      .map((a) => ({ achievementId: a.achievementId, awardedAt: a.awardedAt })),
    contests: db.contests
      .filter((c) => c.registeredUserIds.includes(user.id))
      .map((c) => ({ slug: c.slug, title: c.title })),
  };
}

export async function createContestTeam(
  contestSlug: string,
  userId: string,
  name: string
) {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: contest } = await supabase
      .from("contests")
      .select("id, status, ends_at")
      .eq("slug", contestSlug)
      .maybeSingle();
    if (!contest?.id) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
    if ((contest.status ?? "published") !== "published") {
      throw new ConsinzoError("CONTEST_NOT_OPEN", "Teams can only be formed for published contests.", 400);
    }
    if (new Date().toISOString() > String(contest.ends_at)) {
      throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
    }

    const { data: existingEntry } = await supabase
      .from("contest_entries")
      .select("team_id")
      .eq("contest_id", contest.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (existingEntry?.team_id) {
      throw new ConsinzoError(
        "ALREADY_ON_TEAM",
        "You are already on a team in this competition. One team per participant keeps scoring fair.",
        409
      );
    }

    const { data: team, error } = await supabase
      .from("teams")
      .insert({ contest_id: contest.id, name, captain_id: userId })
      .select("id, name, captain_id, created_at")
      .single();
    if (error || !team) {
      throw new ConsinzoError("TEAM_CREATE_FAILED", error?.message ?? "Team already exists.", 409);
    }
    await supabase.from("team_members").insert({ team_id: team.id, user_id: userId });
    await supabase
      .from("contest_entries")
      .upsert(
        { contest_id: contest.id, user_id: userId, team_id: team.id },
        { onConflict: "contest_id,user_id" }
      );
    return {
      id: team.id,
      contestSlug,
      name: team.name,
      captainId: team.captain_id,
      memberIds: [userId],
      createdAt: team.created_at,
    };
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  if ((contest.status ?? "published") !== "published") {
    throw new ConsinzoError("CONTEST_NOT_OPEN", "Teams can only be formed for published contests.", 400);
  }
  if (new Date().toISOString() > contest.endsAt) {
    throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
  }
  if (db.teams.some((t) => t.contestSlug === contestSlug && t.memberIds.includes(userId))) {
    throw new ConsinzoError(
      "ALREADY_ON_TEAM",
      "You are already on a team in this competition. One team per participant keeps scoring fair.",
      409
    );
  }
  if (db.teams.some((t) => t.contestSlug === contestSlug && t.name.toLowerCase() === name.toLowerCase())) {
    throw new ConsinzoError("TEAM_EXISTS", "A team with this name already exists in this contest.", 409);
  }
  const team = {
    id: crypto.randomUUID(),
    contestSlug,
    name,
    captainId: userId,
    memberIds: [userId],
    createdAt: new Date().toISOString(),
  };
  db.teams.push(team);
  if (!contest.registeredUserIds.includes(userId)) {
    contest.registeredUserIds.push(userId);
  }
  writeDb(db);
  return team;
}

export async function joinContestTeam(contestSlug: string, userId: string, teamId: string) {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: team } = await supabase
      .from("teams")
      .select("id, contest_id, name, captain_id, created_at, contests(status, ends_at, max_team_size)")
      .eq("id", teamId)
      .maybeSingle();
    if (!team) throw new ConsinzoError("NOT_FOUND", "Team not found.", 404);

    const cMeta = (Array.isArray(team.contests) ? team.contests[0] : team.contests) as
      | { status?: string; ends_at?: string; max_team_size?: number }
      | undefined;
    if (cMeta && (cMeta.status ?? "published") !== "published") {
      throw new ConsinzoError("CONTEST_NOT_OPEN", "This competition is not open for team changes.", 400);
    }
    if (cMeta?.ends_at && new Date().toISOString() > String(cMeta.ends_at)) {
      throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
    }

    const { data: existingEntry } = await supabase
      .from("contest_entries")
      .select("team_id")
      .eq("contest_id", team.contest_id)
      .eq("user_id", userId)
      .maybeSingle();
    if (existingEntry?.team_id) {
      if (existingEntry.team_id === team.id) {
        return {
          id: team.id,
          contestSlug,
          name: team.name,
          captainId: team.captain_id,
          memberIds: [userId],
          createdAt: team.created_at,
        };
      }
      throw new ConsinzoError(
        "ALREADY_ON_TEAM",
        "You are already on a team in this competition. One team per participant keeps scoring fair.",
        409
      );
    }

    const { count: currentMembers } = await supabase
      .from("team_members")
      .select("user_id", { count: "exact", head: true })
      .eq("team_id", team.id);
    const maxSize = Number(cMeta?.max_team_size ?? 4);
    if ((currentMembers ?? 0) >= maxSize) {
      throw new ConsinzoError(
        "TEAM_FULL",
        `This team has reached the maximum size of ${maxSize} members.`,
        409
      );
    }

    await supabase
      .from("team_members")
      .upsert({ team_id: team.id, user_id: userId }, { onConflict: "team_id,user_id" });
    await supabase
      .from("contest_entries")
      .upsert(
        { contest_id: team.contest_id, user_id: userId, team_id: team.id },
        { onConflict: "contest_id,user_id" }
      );
    return {
      id: team.id,
      contestSlug,
      name: team.name,
      captainId: team.captain_id,
      memberIds: [userId],
      createdAt: team.created_at,
    };
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  if ((contest.status ?? "published") !== "published") {
    throw new ConsinzoError("CONTEST_NOT_OPEN", "This competition is not open for team changes.", 400);
  }
  if (new Date().toISOString() > contest.endsAt) {
    throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
  }
  const team = db.teams.find((t) => t.contestSlug === contestSlug && t.id === teamId);
  if (!team) throw new ConsinzoError("NOT_FOUND", "Team not found.", 404);
  if (team.memberIds.includes(userId)) {
    return team;
  }
  if (db.teams.some((t) => t.contestSlug === contestSlug && t.memberIds.includes(userId))) {
    throw new ConsinzoError(
      "ALREADY_ON_TEAM",
      "You are already on a team in this competition. One team per participant keeps scoring fair.",
      409
    );
  }
  const maxSize = contest.maxTeamSize ?? 4;
  if (team.memberIds.length >= maxSize) {
    throw new ConsinzoError(
      "TEAM_FULL",
      `This team has reached the maximum size of ${maxSize} members.`,
      409
    );
  }
  team.memberIds.push(userId);
  if (!contest.registeredUserIds.includes(userId)) contest.registeredUserIds.push(userId);
  writeDb(db);
  return team;
}

export async function getContestDetailsAndStandings(contestSlug: string) {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: c } = await supabase
      .from("contests")
      .select("*, contest_challenges(challenge_id, challenges(slug)), contest_entries(user_id)")
      .eq("slug", contestSlug)
      .maybeSingle();
    if (!c) return null;

    const challengeRows = (c.contest_challenges as Array<Record<string, unknown>> | undefined) ?? [];
    const entryRows = (c.contest_entries as Array<{ user_id: string }> | undefined) ?? [];
    const challengeSlugs: string[] = [];
    const challengeIdToSlug = new Map<string, string>();
    for (const cc of challengeRows) {
      const ch = (Array.isArray(cc.challenges) ? cc.challenges[0] : cc.challenges) as
        | { slug?: string }
        | undefined;
      if (ch?.slug) {
        challengeSlugs.push(ch.slug);
        if (cc.challenge_id) challengeIdToSlug.set(String(cc.challenge_id), ch.slug);
      }
    }

    const scoringMethod =
      (c.scoring_method as StoredContest["scoringMethod"] | undefined) ?? "points";
    const contest: StoredContest = {
      slug: String(c.slug),
      title: String(c.title),
      description: String(c.description),
      contestType: c.contest_type as StoredContest["contestType"],
      visibility: c.visibility as StoredContest["visibility"],
      status: (c.status as StoredContest["status"]) ?? "published",
      organizationName: c.organization_name ? String(c.organization_name) : undefined,
      timezone: c.timezone ? String(c.timezone) : "UTC",
      minTeamSize: Number(c.min_team_size ?? 1),
      maxTeamSize: Number(c.max_team_size ?? 4),
      eligibility: c.eligibility ? String(c.eligibility) : undefined,
      rules: c.rules ? String(c.rules) : undefined,
      scoringMethod,
      fairPlay: normalizeFairPlayConfig((c.fair_play as Partial<ContestFairPlayConfig> | null) ?? null),
      startsAt: String(c.starts_at),
      endsAt: String(c.ends_at),
      challengeSlugs,
      organizerId: String(c.organizer_id),
      registeredUserIds: entryRows.map((e) => e.user_id),
    };

    const [{ data: teamRows }, { data: scoreRows }] = await Promise.all([
      supabase
        .from("teams")
        .select("id, name, captain_id, created_at, team_members(user_id, profiles(username, display_name))")
        .eq("contest_id", c.id),
      supabase
        .from("contest_scores")
        .select("user_id, total_score, solved_count, penalty_minutes, is_disqualified, last_accepted_at, profiles(username, display_name)")
        .eq("contest_id", c.id),
    ]);

    const disqualifiedSet = new Set<string>();
    const standings = (scoreRows ?? [])
      .map((cs: Record<string, unknown>) => {
        const uid = String(cs.user_id ?? "");
        const dq = Boolean(cs.is_disqualified);
        if (dq && uid) disqualifiedSet.add(uid);
        const scoreVal = dq ? 0 : Number(cs.total_score ?? 0);
        const solvedCount = dq ? 0 : Number(cs.solved_count ?? 0);
        const penaltyMinutes = dq ? 0 : Number(cs.penalty_minutes ?? 0);
        const prof = (Array.isArray(cs.profiles) ? cs.profiles[0] : cs.profiles) as
          | { username?: string; display_name?: string }
          | undefined;
        return {
          username: prof?.username ?? "developer",
          displayName: prof?.display_name ?? "Developer",
          totalScore: scoreVal,
          solvedCount,
          penaltyMinutes,
          disqualified: dq,
          lastAcceptedAt: String(cs.last_accepted_at ?? ""),
        };
      })
      .sort((a, b) => {
        if (a.disqualified !== b.disqualified) return a.disqualified ? 1 : -1;
        if (scoringMethod === "icpc-penalty") {
          return (
            b.solvedCount - a.solvedCount ||
            b.totalScore - a.totalScore ||
            a.penaltyMinutes - b.penaltyMinutes ||
            a.lastAcceptedAt.localeCompare(b.lastAcceptedAt)
          );
        }
        return b.totalScore - a.totalScore || a.lastAcceptedAt.localeCompare(b.lastAcceptedAt);
      });

    // Compute fair best-per-challenge team scores from within-window submissions
    const allTeamUserIds = Array.from(
      new Set(
        (teamRows ?? []).flatMap((t: Record<string, unknown>) =>
          ((t.team_members as Array<{ user_id: string }>) ?? [])
            .map((m) => String(m.user_id))
            .filter((uid) => !disqualifiedSet.has(uid))
        )
      )
    );
    const challengeIds = Array.from(challengeIdToSlug.keys());
    const bestByUserBySlug = new Map<string, Map<string, number>>();
    if (allTeamUserIds.length > 0 && challengeIds.length > 0) {
      const { data: teamSubs } = await supabase
        .from("submissions")
        .select("user_id, challenge_id, score")
        .in("user_id", allTeamUserIds)
        .in("challenge_id", challengeIds)
        .gte("created_at", String(c.starts_at))
        .lte("created_at", String(c.ends_at));
      for (const s of teamSubs ?? []) {
        const uid = String(s.user_id);
        const chSlug = challengeIdToSlug.get(String(s.challenge_id));
        if (!chSlug) continue;
        const map = bestByUserBySlug.get(uid) ?? new Map<string, number>();
        map.set(chSlug, Math.max(map.get(chSlug) ?? 0, Number(s.score ?? 0)));
        bestByUserBySlug.set(uid, map);
      }
    }

    let plagiarismAlertCount: number;
    try {
      const { count } = await supabase
        .from("contest_plagiarism_flags")
        .select("id", { count: "exact", head: true })
        .eq("contest_id", c.id)
        .neq("status", "dismissed_false_positive");
      plagiarismAlertCount = count ?? 0;
    } catch {
      plagiarismAlertCount = 0;
    }

    const teams = (teamRows ?? [])
      .map((t: Record<string, unknown>) => {
        const tmRows =
          (t.team_members as Array<{
            user_id: string;
            profiles?: { username?: string; display_name?: string } | Array<{ username?: string; display_name?: string }>;
          }>) ?? [];
        const memberIds = tmRows.map((m) => String(m.user_id));
        const activeMemberMaps = memberIds
          .filter((uid) => !disqualifiedSet.has(uid))
          .map((uid) => bestByUserBySlug.get(uid) ?? new Map<string, number>());
        const teamScore = computeFairTeamScore(activeMemberMaps, challengeSlugs);
        return {
          id: String(t.id),
          contestSlug,
          name: String(t.name),
          captainId: String(t.captain_id),
          memberIds,
          teamScore,
          createdAt: String(t.created_at),
          members: tmRows.map((m) => {
            const prof = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
            return {
              username: prof?.username ?? "developer",
              displayName: prof?.display_name ?? "Developer",
            };
          }),
        };
      })
      .sort((a, b) => b.teamScore - a.teamScore);

    return { contest, teams, standings, plagiarismAlertCount };
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === contestSlug);
  if (!contest) return null;

  const hydratedContest: StoredContest = {
    ...contest,
    status: contest.status ?? "published",
    scoringMethod: contest.scoringMethod ?? "points",
    minTeamSize: contest.minTeamSize ?? 1,
    maxTeamSize: contest.maxTeamSize ?? 4,
    fairPlay: normalizeFairPlayConfig(contest.fairPlay),
  };

  const disqualifiedSet = new Set(
    db.contestDisqualifications.filter((d) => d.contestSlug === contestSlug).map((d) => d.userId)
  );
  const challengeSet = new Set(contest.challengeSlugs);

  const contestScores = db.contestScores.filter((cs) => cs.contestSlug === contestSlug);

  // Build per-user best scores within [startsAt, endsAt] for fair team calculation
  const bestByUserBySlug = new Map<string, Map<string, number>>();
  for (const sub of db.submissions) {
    if (
      !challengeSet.has(sub.challengeSlug) ||
      disqualifiedSet.has(sub.userId) ||
      sub.createdAt < contest.startsAt ||
      sub.createdAt > contest.endsAt
    ) {
      continue;
    }
    const map = bestByUserBySlug.get(sub.userId) ?? new Map<string, number>();
    map.set(sub.challengeSlug, Math.max(map.get(sub.challengeSlug) ?? 0, sub.score));
    bestByUserBySlug.set(sub.userId, map);
  }

  const teams = db.teams
    .filter((t) => t.contestSlug === contestSlug)
    .map((t) => {
      const memberMaps = t.memberIds
        .filter((uid) => !disqualifiedSet.has(uid))
        .map((uid) => bestByUserBySlug.get(uid) ?? new Map<string, number>());
      return {
        ...t,
        teamScore: computeFairTeamScore(memberMaps, contest.challengeSlugs),
        members: t.memberIds.map((uid) => {
          const u = db.users.find((x) => x.id === uid);
          return { username: u?.username ?? "developer", displayName: u?.displayName ?? "Developer" };
        }),
      };
    })
    .sort((a, b) => b.teamScore - a.teamScore);

  const scoringMethod = hydratedContest.scoringMethod ?? "points";
  const standings = contestScores
    .map((cs) => {
      const u = db.users.find((x) => x.id === cs.userId);
      const dq = Boolean(cs.isDisqualified) || disqualifiedSet.has(cs.userId);
      return {
        username: u?.username ?? "developer",
        displayName: u?.displayName ?? "Developer",
        totalScore: dq ? 0 : cs.totalScore,
        solvedCount: dq ? 0 : (cs.solvedCount ?? 0),
        penaltyMinutes: dq ? 0 : (cs.penaltyMinutes ?? 0),
        disqualified: dq,
        lastAcceptedAt: cs.lastAcceptedAt,
      };
    })
    .sort((a, b) => {
      if (a.disqualified !== b.disqualified) return a.disqualified ? 1 : -1;
      if (scoringMethod === "icpc-penalty") {
        return (
          b.solvedCount - a.solvedCount ||
          b.totalScore - a.totalScore ||
          a.penaltyMinutes - b.penaltyMinutes ||
          a.lastAcceptedAt.localeCompare(b.lastAcceptedAt)
        );
      }
      return b.totalScore - a.totalScore || a.lastAcceptedAt.localeCompare(b.lastAcceptedAt);
    });

  const plagiarismAlertCount = db.contestPlagiarismFlags.filter(
    (f) => f.contestSlug === contestSlug && f.status !== "dismissed_false_positive"
  ).length;

  return { contest: hydratedContest, teams, standings, plagiarismAlertCount };
}

async function resolveSupabaseSecurityMissionId(missionSlug: string): Promise<string | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  const { data: existing } = await supabase
    .from("security_missions")
    .select("id")
    .eq("slug", missionSlug)
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const challengeId = await resolveSupabaseChallengeId(missionSlug);
  const challenge = getPublicChallengeBySlug(missionSlug);
  if (!challenge) return null;

  const { data: created, error } = await supabase
    .from("security_missions")
    .upsert(
      {
        slug: challenge.manifest.slug,
        challenge_id: challengeId,
        title: challenge.manifest.title,
        mission_type: challenge.manifest.tags.includes("exploit") ? "exploit" : "patch",
        vulnerability_class: challenge.manifest.tags[0] ?? "smart-contract-security",
        severity:
          challenge.manifest.difficulty === "legend"
            ? "critical"
            : challenge.manifest.difficulty === "hard"
              ? "high"
              : "medium",
        requires_human_review: true,
        publication_status: challenge.manifest.publication_status,
      },
      { onConflict: "slug" }
    )
    .select("id")
    .single();

  if (error || !created) return null;
  return created.id as string;
}

export async function listAuditReportsForActor(
  userId: string,
  isReviewer: boolean
): Promise<StoredAuditReport[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    let query = supabase
      .from("audit_reports")
      .select(
        "id, status, reviewer_feedback, submitted_at, author_id, security_missions(slug), security_findings(*), profiles!audit_reports_author_id_fkey(username)"
      )
      .order("submitted_at", { ascending: false })
      .limit(50);

    if (!isReviewer) {
      query = query.eq("author_id", userId);
    }

    const { data } = await query;
    return (data ?? []).map((row: Record<string, unknown>) => {
      const mission = (
        Array.isArray(row.security_missions) ? row.security_missions[0] : row.security_missions
      ) as { slug?: string } | undefined;
      const finding = (
        Array.isArray(row.security_findings) ? row.security_findings[0] : row.security_findings
      ) as Record<string, unknown> | undefined;
      const author = (Array.isArray(row.profiles) ? row.profiles[0] : row.profiles) as
        | { username?: string }
        | undefined;

      return {
        id: String(row.id),
        missionSlug: mission?.slug ?? "",
        authorId: String(row.author_id),
        authorUsername: author?.username ?? "researcher",
        title: String(finding?.title ?? "Security Finding"),
        severity: (finding?.severity as StoredAuditReport["severity"]) ?? "high",
        affectedComponent: String(finding?.affected_component ?? ""),
        rootCause: String(finding?.root_cause ?? ""),
        attackScenario: String(finding?.attack_scenario ?? ""),
        impact: String(finding?.impact ?? ""),
        proofOfConcept: String(finding?.proof_of_concept ?? ""),
        recommendedRemediation: String(finding?.recommended_remediation ?? ""),
        status: (row.status as StoredAuditReport["status"]) ?? "submitted",
        reviewerFeedback: row.reviewer_feedback ? String(row.reviewer_feedback) : undefined,
        createdAt: String(row.submitted_at),
      };
    });
  }

  const db = readDb();
  return isReviewer
    ? db.auditReports
    : db.auditReports.filter((r) => r.authorId === userId);
}

export async function createAuditReport(report: StoredAuditReport): Promise<void> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const missionId = await resolveSupabaseSecurityMissionId(report.missionSlug);
    if (!missionId) {
      throw new ConsinzoError("MISSION_NOT_FOUND", "Security mission not found.", 404);
    }

    const { error: repErr } = await supabase.from("audit_reports").insert({
      id: report.id,
      mission_id: missionId,
      author_id: report.authorId,
      status: report.status,
      submitted_at: report.createdAt,
    });
    if (repErr) {
      throw new ConsinzoError("DB_ERROR", repErr.message, 500);
    }

    await supabase.from("security_findings").insert({
      audit_report_id: report.id,
      title: report.title,
      severity: report.severity,
      affected_component: report.affectedComponent,
      root_cause: report.rootCause,
      attack_scenario: report.attackScenario,
      impact: report.impact,
      proof_of_concept: report.proofOfConcept,
      recommended_remediation: report.recommendedRemediation,
    });
    return;
  }

  const db = readDb();
  db.auditReports.unshift(report);
  writeDb(db);
}

export async function reviewAuditReport(input: {
  reportId: string;
  reviewerId: string;
  decision: "accepted" | "needs_revision";
  feedback: string;
}): Promise<StoredAuditReport | null> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: updated, error } = await supabase
      .from("audit_reports")
      .update({
        status: input.decision,
        reviewer_id: input.reviewerId,
        reviewer_feedback: input.feedback,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", input.reportId)
      .select("id")
      .maybeSingle();

    if (error || !updated) return null;

    await supabase.from("admin_audit_logs").insert({
      actor_id: input.reviewerId,
      action: `audit_report.${input.decision}`,
      target_type: "audit_report",
      target_id: input.reportId,
      metadata: { decision: input.decision },
    });

    const reports = await listAuditReportsForActor(input.reviewerId, true);
    return reports.find((r) => r.id === input.reportId) ?? null;
  }

  const db = readDb();
  const report = db.auditReports.find((r) => r.id === input.reportId);
  if (!report) return null;
  report.status = input.decision;
  report.reviewerFeedback = input.feedback;
  db.adminAuditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: input.reviewerId,
    action: `audit_report.${input.decision}`,
    targetType: "audit_report",
    targetId: report.id,
    metadata: { missionSlug: report.missionSlug },
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  return report;
}

export async function listContestsWithCounts(): Promise<
  Array<StoredContest & { participantCount: number }>
> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from("contests")
      .select("*, contest_challenges(challenges(slug)), contest_entries(user_id)")
      .order("starts_at", { ascending: false });

    if (data && data.length > 0) {
      return data.map((c: Record<string, unknown>) => {
        const challengeRows = (c.contest_challenges as Array<Record<string, unknown>> | undefined) ?? [];
        const entryRows = (c.contest_entries as Array<{ user_id: string }> | undefined) ?? [];
        const challengeSlugs = challengeRows
          .map((cc) => {
            const ch = (Array.isArray(cc.challenges) ? cc.challenges[0] : cc.challenges) as
              | { slug?: string }
              | undefined;
            return ch?.slug ?? "";
          })
          .filter(Boolean);
        return {
          slug: String(c.slug),
          title: String(c.title),
          description: String(c.description),
          contestType: c.contest_type as StoredContest["contestType"],
          visibility: c.visibility as StoredContest["visibility"],
          status: (c.status as StoredContest["status"]) ?? "published",
          organizationName: c.organization_name ? String(c.organization_name) : undefined,
          timezone: c.timezone ? String(c.timezone) : "UTC",
          minTeamSize: Number(c.min_team_size ?? 1),
          maxTeamSize: Number(c.max_team_size ?? 4),
          eligibility: c.eligibility ? String(c.eligibility) : undefined,
          rules: c.rules ? String(c.rules) : undefined,
          scoringMethod:
            (c.scoring_method as StoredContest["scoringMethod"] | undefined) ?? "points",
          fairPlay: normalizeFairPlayConfig(
            (c.fair_play as Partial<ContestFairPlayConfig> | null) ?? null
          ),
          startsAt: String(c.starts_at),
          endsAt: String(c.ends_at),
          challengeSlugs,
          organizerId: String(c.organizer_id),
          registeredUserIds: entryRows.map((e) => e.user_id),
          participantCount: entryRows.length,
        };
      });
    }
  }

  const db = readDb();
  return db.contests.map((c) => ({
    ...c,
    status: c.status ?? "published",
    minTeamSize: c.minTeamSize ?? 1,
    maxTeamSize: c.maxTeamSize ?? 4,
    scoringMethod: c.scoringMethod ?? "points",
    fairPlay: normalizeFairPlayConfig(c.fairPlay),
    participantCount: c.registeredUserIds.length,
  }));
}

export async function createContestRecord(contest: StoredContest): Promise<StoredContest> {
  const normalizedContest: StoredContest = {
    ...contest,
    status: contest.status ?? "published",
    minTeamSize: contest.minTeamSize ?? 1,
    maxTeamSize: Math.max(contest.minTeamSize ?? 1, contest.maxTeamSize ?? 4),
    scoringMethod: contest.scoringMethod ?? "points",
    fairPlay: normalizeFairPlayConfig(contest.fairPlay),
  };

  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: created, error } = await supabase
      .from("contests")
      .insert({
        slug: normalizedContest.slug,
        title: normalizedContest.title,
        description: normalizedContest.description,
        contest_type: normalizedContest.contestType,
        visibility: normalizedContest.visibility,
        status: normalizedContest.status,
        organization_name: normalizedContest.organizationName ?? null,
        timezone: normalizedContest.timezone ?? "UTC",
        min_team_size: normalizedContest.minTeamSize,
        max_team_size: normalizedContest.maxTeamSize,
        eligibility: normalizedContest.eligibility ?? null,
        rules: normalizedContest.rules ?? null,
        scoring_method: normalizedContest.scoringMethod,
        starts_at: normalizedContest.startsAt,
        ends_at: normalizedContest.endsAt,
        organizer_id: normalizedContest.organizerId,
      })
      .select("id")
      .single();

    if (error || !created) {
      throw new ConsinzoError("CONTEST_CREATE_FAILED", error?.message ?? "Failed to create contest", 400);
    }

    try {
      await supabase
        .from("contests")
        .update({ fair_play: normalizedContest.fairPlay })
        .eq("id", created.id);
    } catch {
      // Non-fatal if migration 0016 hasn't been applied yet
    }

    for (let i = 0; i < normalizedContest.challengeSlugs.length; i++) {
      const chId = await resolveSupabaseChallengeId(normalizedContest.challengeSlugs[i]!);
      if (chId) {
        await supabase.from("contest_challenges").insert({
          contest_id: created.id,
          challenge_id: chId,
          display_order: i + 1,
        });
      }
    }
    return normalizedContest;
  }

  const db = readDb();
  db.contests.push(normalizedContest);
  writeDb(db);
  return normalizedContest;
}

export async function writeAuditLog(input: {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    await supabase.from("admin_audit_logs").insert({
      actor_id: input.actorId,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId,
      metadata: input.metadata ?? {},
    });
    return;
  }

  const db = readDb();
  db.adminAuditLogs.unshift({
    id: crypto.randomUUID(),
    actorId: input.actorId,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
}

export async function listAuditLogs(): Promise<StoredAuditLog[]> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from("admin_audit_logs")
      .select("id, actor_id, action, target_type, target_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    return (data ?? []).map((l) => ({
      id: l.id,
      actorId: l.actor_id,
      action: l.action,
      targetType: l.target_type,
      targetId: l.target_id,
      metadata: (l.metadata ?? {}) as Record<string, unknown>,
      createdAt: l.created_at,
    }));
  }
  return readDb().adminAuditLogs.slice(0, 50);
}

export async function updateContestRecord(
  slug: string,
  actorId: string,
  isPlatformAdmin: boolean,
  patch: {
    status?: "draft" | "published" | "paused" | "cancelled" | "archived";
    title?: string;
    description?: string;
    visibility?: "public" | "private";
    rules?: string;
    fairPlay?: Partial<ContestFairPlayConfig>;
    announcement?: { title: string; body: string };
  }
): Promise<StoredContest> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();

  if (env.isSupabaseConfigured && supabase) {
    const { data: existing } = await supabase
      .from("contests")
      .select("id, slug, title, description, contest_type, visibility, starts_at, ends_at, organizer_id")
      .eq("slug", slug)
      .maybeSingle();

    if (!existing) {
      throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
    }
    if (existing.organizer_id !== actorId && !isPlatformAdmin) {
      throw new ConsinzoError("FORBIDDEN", "Only the competition organizer or platform admin can modify this contest.", 403);
    }

    const updatePayload: Record<string, unknown> = {};
    if (patch.status) updatePayload.status = patch.status;
    if (patch.title) updatePayload.title = patch.title;
    if (patch.description) updatePayload.description = patch.description;
    if (patch.visibility) updatePayload.visibility = patch.visibility;
    if (patch.rules !== undefined) updatePayload.rules = patch.rules;
    if (patch.fairPlay) updatePayload.fair_play = normalizeFairPlayConfig(patch.fairPlay);

    if (Object.keys(updatePayload).length > 0) {
      const { error } = await supabase.from("contests").update(updatePayload).eq("id", existing.id);
      if (error) {
        throw new ConsinzoError("CONTEST_UPDATE_FAILED", error.message, 400);
      }
    }

    if (patch.announcement) {
      const { error: annError } = await supabase.from("contest_announcements").insert({
        contest_id: existing.id,
        author_id: actorId,
        title: patch.announcement.title,
        body: patch.announcement.body,
      });
      if (annError) {
        throw new ConsinzoError("ANNOUNCEMENT_CREATE_FAILED", annError.message, 400);
      }
    }

    await writeAuditLog({
      actorId,
      action: "contest.updated",
      targetType: "contest",
      targetId: slug,
      metadata: { patchKeys: Object.keys(patch) },
    });

    return {
      slug: existing.slug,
      title: patch.title ?? existing.title,
      description: patch.description ?? existing.description,
      contestType: existing.contest_type as StoredContest["contestType"],
      visibility: (patch.visibility ?? existing.visibility) as StoredContest["visibility"],
      status: patch.status,
      startsAt: existing.starts_at,
      endsAt: existing.ends_at,
      challengeSlugs: [],
      organizerId: existing.organizer_id,
      registeredUserIds: [],
    };
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === slug);
  if (!contest) {
    throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  }
  if (contest.organizerId !== actorId && !isPlatformAdmin) {
    throw new ConsinzoError(
      "FORBIDDEN",
      "Only the competition organizer or platform admin can modify this contest.",
      403
    );
  }
  if (patch.status) contest.status = patch.status;
  if (patch.title) contest.title = patch.title;
  if (patch.description) contest.description = patch.description;
  if (patch.visibility) contest.visibility = patch.visibility;
  if (patch.rules !== undefined) contest.rules = patch.rules;
  if (patch.fairPlay) {
    contest.fairPlay = normalizeFairPlayConfig({ ...contest.fairPlay, ...patch.fairPlay });
  }
  if (patch.announcement) {
    contest.announcements = contest.announcements ?? [];
    contest.announcements.unshift({
      id: `ann_${Date.now()}`,
      title: patch.announcement.title,
      body: patch.announcement.body,
      createdAt: new Date().toISOString(),
    });
  }
  writeDb(db);

  await writeAuditLog({
    actorId,
    action: "contest.updated",
    targetType: "contest",
    targetId: slug,
    metadata: { patchKeys: Object.keys(patch) },
  });

  return contest;
}

export async function registerUserForContest(
  slug: string,
  userId: string
): Promise<{ registered: boolean; participantCount: number }> {
  const nowIso = new Date().toISOString();
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data: contest } = await supabase
      .from("contests")
      .select("id, status, ends_at")
      .eq("slug", slug)
      .maybeSingle();

    if (contest?.id) {
      if ((contest.status ?? "published") !== "published") {
        throw new ConsinzoError("CONTEST_NOT_OPEN", "Registration is closed for this contest.", 400);
      }
      if (nowIso > String(contest.ends_at)) {
        throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
      }
      await supabase
        .from("contest_entries")
        .upsert({ contest_id: contest.id, user_id: userId }, { onConflict: "contest_id,user_id" });
      const { count } = await supabase
        .from("contest_entries")
        .select("id", { count: "exact", head: true })
        .eq("contest_id", contest.id);
      return { registered: true, participantCount: count ?? 1 };
    }
  }

  const db = readDb();
  const contest = db.contests.find((c) => c.slug === slug);
  if (!contest) {
    throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  }
  if ((contest.status ?? "published") !== "published") {
    throw new ConsinzoError("CONTEST_NOT_OPEN", "Registration is closed for this contest.", 400);
  }
  if (nowIso > contest.endsAt) {
    throw new ConsinzoError("CONTEST_ENDED", "This competition has already ended.", 400);
  }
  if (!contest.registeredUserIds.includes(userId)) {
    contest.registeredUserIds.push(userId);
    writeDb(db);
  }
  return { registered: true, participantCount: contest.registeredUserIds.length };
}

export async function getAdminStatsSnapshot(): Promise<{
  registeredUsers: number;
  totalSubmissions: number;
  pendingAuditReports: number;
  recentSubmissions: StoredSubmission[];
  auditReports: StoredAuditReport[];
  auditLogs: StoredAuditLog[];
}> {
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const [{ count: userCount }, { count: subCount }, reports, { data: logRows }] =
      await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("submissions").select("id", { count: "exact", head: true }),
        listAuditReportsForActor("admin", true),
        supabase
          .from("admin_audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    return {
      registeredUsers: userCount ?? 0,
      totalSubmissions: subCount ?? 0,
      pendingAuditReports: reports.filter((r) => r.status === "submitted").length,
      recentSubmissions: [],
      auditReports: reports,
      auditLogs: (logRows ?? []).map((l) => ({
        id: String(l.id),
        actorId: String(l.actor_id ?? ""),
        action: String(l.action),
        targetType: String(l.target_type),
        targetId: String(l.target_id),
        metadata: (l.metadata as Record<string, unknown>) ?? {},
        createdAt: String(l.created_at),
      })),
    };
  }

  const db = readDb();
  return {
    registeredUsers: db.users.length,
    totalSubmissions: db.submissions.length,
    pendingAuditReports: db.auditReports.filter((r) => r.status === "submitted").length,
    recentSubmissions: db.submissions.slice(0, 20),
    auditReports: db.auditReports,
    auditLogs: db.adminAuditLogs.slice(0, 30),
  };
}

export type { StoredContest, StoredUser };

/** Grants badges that are earned outside a challenge submission, such as finishing a course. */
export async function awardAchievements(userId: string, achievementIds: string[]): Promise<void> {
  if (achievementIds.length === 0) return;
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    await supabase.from("achievements").upsert(
      achievementIds.map((id) => {
        const meta = getAchievementMeta(id);
        return {
          id: meta.id,
          title: meta.title,
          description: meta.description,
          criteria_type: `server_verified_${meta.rarity.toLowerCase()}`,
        };
      }),
      { onConflict: "id" }
    );
    await supabase.from("user_achievements").upsert(
      achievementIds.map((achievementId) => ({ user_id: userId, achievement_id: achievementId })),
      { onConflict: "user_id,achievement_id" }
    );
    return;
  }
  const db = readDb();
  const now = new Date().toISOString();
  let changed = false;
  for (const achievementId of achievementIds) {
    if (!db.achievements.some((a) => a.userId === userId && a.achievementId === achievementId)) {
      db.achievements.push({ userId, achievementId, awardedAt: now });
      changed = true;
    }
  }
  if (changed) writeDb(db);
}

/** The account behind a username, for pages that are public whatever the profile setting. */
export async function findUserByUsername(
  username: string
): Promise<{ id: string; username: string; displayName: string } | null> {
  const norm = username.trim().toLowerCase();
  if (!/^[a-z0-9_-]{3,32}$/.test(norm)) return null;
  const env = getServerEnv();
  const supabase = getSupabaseAdminClient();
  if (env.isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from("profiles")
      .select("id, username, display_name")
      .eq("username", norm)
      .maybeSingle();
    if (!data) return null;
    return {
      id: String(data.id),
      username: String(data.username),
      displayName: String(data.display_name ?? data.username),
    };
  }
  const user = readDb().users.find((u) => u.username === norm);
  return user ? { id: user.id, username: user.username, displayName: user.displayName } : null;
}
