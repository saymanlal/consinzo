import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export async function listAdminCompetitionsConsole() {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const [contestsRes, flagsRes, orgsRes, certsRes] = await Promise.all([
      supabase.from("contests").select("*").order("starts_at", { ascending: false }).limit(100),
      supabase
        .from("contest_plagiarism_flags")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("organisations").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("issued_certificates").select("*").order("issued_at", { ascending: false }).limit(100),
    ]);
    return {
      competitions: contestsRes.data ?? [],
      plagiarismFlags: flagsRes.data ?? [],
      organisations: orgsRes.data ?? [],
      certificates: certsRes.data ?? [],
    };
  }

  const db = readDb();
  const userById = new Map(db.users.map((u) => [u.id, u.username]));
  const subById = new Map(db.submissions.map((s) => [s.id, s]));

  const flagsWithCode = db.contestPlagiarismFlags.map((f) => ({
    ...f,
    userAUsername: userById.get(f.userAId) ?? f.userAId.slice(0, 8),
    userBUsername: userById.get(f.userBId) ?? f.userBId.slice(0, 8),
    submissionAFiles: subById.get(f.submissionAId)?.submittedFiles ?? [],
    submissionBFiles: subById.get(f.submissionBId)?.submittedFiles ?? [],
  }));

  const certsWithUser = db.issuedCertificates.map((c) => ({
    ...c,
    username: userById.get(c.userId) ?? c.userId.slice(0, 8),
  }));

  return {
    competitions: db.contests,
    plagiarismFlags: flagsWithCode,
    organisations: db.organisations,
    certificates: certsWithUser,
  };
}

export async function updateCompetitionAdmin(input: {
  actorId: string;
  slug: string;
  action: "approve" | "reject" | "end_early" | "freeze_leaderboard" | "unfreeze_leaderboard" | "edit";
  title?: string;
  visibility?: "public" | "private";
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (supabase) {
    const patch: Record<string, unknown> = {};
    if (input.action === "approve") {
      patch.approval_status = "approved";
      patch.status = "published";
    } else if (input.action === "reject") {
      patch.approval_status = "rejected";
      patch.status = "cancelled";
    } else if (input.action === "end_early") {
      patch.ended_early_at = now;
      patch.ends_at = now;
      patch.status = "archived";
    } else if (input.action === "freeze_leaderboard") {
      patch.leaderboard_frozen = true;
    } else if (input.action === "unfreeze_leaderboard") {
      patch.leaderboard_frozen = false;
    } else if (input.action === "edit") {
      if (input.title) patch.title = input.title.trim();
      if (input.visibility) patch.visibility = input.visibility;
    }
    const { data } = await supabase
      .from("contests")
      .update(patch)
      .eq("slug", input.slug)
      .select("slug")
      .maybeSingle();
    if (!data) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
  } else {
    const db = readDb();
    const contest = db.contests.find((c) => c.slug === input.slug);
    if (!contest) throw new ConsinzoError("NOT_FOUND", "Competition not found.", 404);
    if (input.action === "approve") {
      contest.approvalStatus = "approved";
      contest.status = "published";
    } else if (input.action === "reject") {
      contest.approvalStatus = "rejected";
      contest.status = "cancelled";
    } else if (input.action === "end_early") {
      contest.endedEarlyAt = now;
      contest.endsAt = now;
      contest.status = "archived";
    } else if (input.action === "freeze_leaderboard") {
      contest.leaderboardFrozen = true;
    } else if (input.action === "unfreeze_leaderboard") {
      contest.leaderboardFrozen = false;
    } else if (input.action === "edit") {
      if (input.title) contest.title = input.title.trim();
      if (input.visibility) contest.visibility = input.visibility;
    }
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: `competition.${input.action}`,
    targetType: "contest",
    targetId: input.slug,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true, slug: input.slug, action: input.action };
}

export async function correctLeaderboardScore(input: {
  actorId: string;
  contestSlug: string;
  userId: string;
  newScore: number;
  reason: string;
  ipAddress: string;
  userAgent: string;
}) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase
      .from("contest_scores")
      .update({ score: input.newScore })
      .eq("contest_slug", input.contestSlug)
      .eq("user_id", input.userId);
  } else {
    const db = readDb();
    const score = db.contestScores.find(
      (s) => s.contestSlug === input.contestSlug && s.userId === input.userId
    );
    if (!score) {
      db.contestScores.push({
        contestSlug: input.contestSlug,
        userId: input.userId,
        totalScore: input.newScore,
        lastAcceptedAt: new Date().toISOString(),
      });
    } else {
      score.totalScore = input.newScore;
      score.lastAcceptedAt = new Date().toISOString();
    }
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "competition.leaderboard_corrected",
    targetType: "contest_score",
    targetId: `${input.contestSlug}:${input.userId}`,
    afterState: { newScore: input.newScore },
    reason: input.reason,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true };
}

export async function reviewPlagiarismFlagAdmin(input: {
  actorId: string;
  flagId: string;
  status: "confirmed_plagiarism" | "dismissed_false_positive";
  appealStatus?: "none" | "pending" | "accepted" | "rejected";
  reviewerNotes?: string;
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("contest_plagiarism_flags")
      .update({
        status: input.status,
        appeal_status: input.appealStatus ?? "none",
        reviewer_notes: input.reviewerNotes ?? null,
        reviewed_by: input.actorId,
        reviewed_at: now,
      })
      .eq("id", input.flagId)
      .select("id")
      .maybeSingle();
    if (!data) throw new ConsinzoError("NOT_FOUND", "Plagiarism flag not found.", 404);
  } else {
    const db = readDb();
    const flag = db.contestPlagiarismFlags.find((f) => f.id === input.flagId);
    if (!flag) throw new ConsinzoError("NOT_FOUND", "Plagiarism flag not found.", 404);
    flag.status = input.status;
    if (input.appealStatus) flag.appealStatus = input.appealStatus;
    if (input.reviewerNotes !== undefined) flag.reviewerNotes = input.reviewerNotes;
    flag.reviewedBy = input.actorId;
    flag.reviewedAt = now;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "competition.plagiarism_reviewed",
    targetType: "plagiarism_flag",
    targetId: input.flagId,
    afterState: { status: input.status, appealStatus: input.appealStatus },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true };
}

export async function createOrVerifyOrganisation(input: {
  actorId: string;
  mode: "create" | "verify";
  slug: string;
  name?: string;
  contactEmail?: string;
  verified?: boolean;
  ipAddress: string;
  userAgent: string;
}) {
  const slug = input.slug.trim().toLowerCase();
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (input.mode === "create") {
    const id = crypto.randomUUID();
    if (supabase) {
      await supabase.from("organisations").insert({
        id,
        slug,
        name: (input.name ?? slug).trim(),
        contact_email: (input.contactEmail ?? "").trim(),
        verified: Boolean(input.verified),
        created_at: now,
      });
    } else {
      const db = readDb();
      if (db.organisations.some((o) => o.slug === slug)) {
        throw new ConsinzoError("CONFLICT", "Organisation slug already exists.", 409);
      }
      db.organisations.unshift({
        id,
        slug,
        name: (input.name ?? slug).trim(),
        contactEmail: (input.contactEmail ?? "").trim(),
        verified: Boolean(input.verified),
        createdAt: now,
      });
      writeDb(db);
    }
    await recordAdminAudit({
      actorId: input.actorId,
      action: "organisation.created",
      targetType: "organisation",
      targetId: slug,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, id, slug };
  }

  if (supabase) {
    await supabase
      .from("organisations")
      .update({ verified: Boolean(input.verified) })
      .eq("slug", slug);
  } else {
    const db = readDb();
    const org = db.organisations.find((o) => o.slug === slug);
    if (!org) throw new ConsinzoError("NOT_FOUND", "Organisation not found.", 404);
    org.verified = Boolean(input.verified);
    writeDb(db);
  }
  await recordAdminAudit({
    actorId: input.actorId,
    action: "organisation.verification_updated",
    targetType: "organisation",
    targetId: slug,
    afterState: { verified: Boolean(input.verified) },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true, slug, verified: Boolean(input.verified) };
}

export async function manageCertificateAdmin(input: {
  actorId: string;
  mode: "issue" | "verify" | "revoke";
  userId?: string;
  title?: string;
  courseOrContestSlug?: string;
  certificateCode?: string;
  reason?: string;
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (input.mode === "issue") {
    if (!input.userId || !input.title) {
      throw new ConsinzoError("VALIDATION_ERROR", "userId and title are required.", 400);
    }
    const id = crypto.randomUUID();
    const code = `CERT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    if (supabase) {
      await supabase.from("issued_certificates").insert({
        id,
        certificate_code: code,
        user_id: input.userId,
        title: input.title.trim(),
        course_or_contest_slug: input.courseOrContestSlug ?? "",
        issued_by: input.actorId,
        issued_at: now,
      });
    } else {
      const db = readDb();
      db.issuedCertificates.unshift({
        id,
        certificateCode: code,
        userId: input.userId,
        title: input.title.trim(),
        courseOrContestSlug: input.courseOrContestSlug ?? "",
        issuedBy: input.actorId,
        issuedAt: now,
      });
      writeDb(db);
    }
    await recordAdminAudit({
      actorId: input.actorId,
      action: "certificate.issued",
      targetType: "certificate",
      targetId: code,
      afterState: { userId: input.userId, title: input.title },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, id, certificateCode: code };
  }

  if (input.mode === "verify") {
    const code = (input.certificateCode ?? "").trim().toUpperCase();
    if (supabase) {
      const { data } = await supabase
        .from("issued_certificates")
        .select("*")
        .eq("certificate_code", code)
        .maybeSingle();
      if (!data) return { valid: false, certificate: null };
      return { valid: !data.revoked_at, certificate: data };
    }
    const db = readDb();
    const cert = db.issuedCertificates.find((c) => c.certificateCode === code);
    if (!cert) return { valid: false, certificate: null };
    return { valid: !cert.revokedAt, certificate: cert };
  }

  // Revoke
  const code = (input.certificateCode ?? "").trim().toUpperCase();
  if (!code || !input.reason?.trim()) {
    throw new ConsinzoError("VALIDATION_ERROR", "certificateCode and reason are required.", 400);
  }
  if (supabase) {
    const { data } = await supabase
      .from("issued_certificates")
      .update({
        revoked_at: now,
        revoked_by: input.actorId,
        revoke_reason: input.reason.trim(),
      })
      .eq("certificate_code", code)
      .select("id")
      .maybeSingle();
    if (!data) throw new ConsinzoError("NOT_FOUND", "Certificate not found.", 404);
  } else {
    const db = readDb();
    const cert = db.issuedCertificates.find((c) => c.certificateCode === code);
    if (!cert) throw new ConsinzoError("NOT_FOUND", "Certificate not found.", 404);
    cert.revokedAt = now;
    cert.revokedBy = input.actorId;
    cert.revokeReason = input.reason.trim();
    writeDb(db);
  }
  await recordAdminAudit({
    actorId: input.actorId,
    action: "certificate.revoked",
    targetType: "certificate",
    targetId: code,
    reason: input.reason.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true, certificateCode: code, revoked: true };
}
