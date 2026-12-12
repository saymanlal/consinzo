import crypto from "node:crypto";
import { ConsinzoError } from "@consinzo/shared";
import { getPublishedChallenges } from "@/lib/challenges";
import { ACADEMY_COURSES } from "@/lib/academy";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export type ContentEntityType = "challenge" | "mission" | "course";

export interface ContentMetrics {
  attempts: number;
  passRate: number | null;
  dropOffPct: number | null;
  avgTimeMs: number | null;
  compileErrors: number;
}

export interface AdminContentSummary {
  entityType: ContentEntityType;
  slug: string;
  title: string;
  ecosystem: string;
  difficulty: string;
  points: number;
  latestVersion: number;
  publicationStatus: string;
  metrics: ContentMetrics;
}

export async function listAdminContent(entityType?: ContentEntityType): Promise<AdminContentSummary[]> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  const db = supabase ? null : readDb();

  // Compute per-challenge submission metrics
  const metricsBySlug = new Map<
    string,
    { attempts: number; passed: number; compileErrors: number; totalMs: number; users: Set<string>; passedUsers: Set<string> }
  >();

  if (supabase) {
    const { data: subs } = await supabase
      .from("submissions")
      .select("challenge_id, user_id, passed, compiled, duration_ms, challenges(slug)")
      .limit(5000);
    for (const row of subs ?? []) {
      const chRel = row.challenges as { slug?: string } | Array<{ slug?: string }> | null;
      const slug = Array.isArray(chRel) ? chRel[0]?.slug : chRel?.slug;
      if (!slug) continue;
      const m = metricsBySlug.get(slug) ?? {
        attempts: 0,
        passed: 0,
        compileErrors: 0,
        totalMs: 0,
        users: new Set<string>(),
        passedUsers: new Set<string>(),
      };
      m.attempts += 1;
      if (row.passed) {
        m.passed += 1;
        m.passedUsers.add(String(row.user_id));
      }
      if (!row.compiled) m.compileErrors += 1;
      m.totalMs += Number(row.duration_ms ?? 0);
      m.users.add(String(row.user_id));
      metricsBySlug.set(slug, m);
    }
  } else if (db) {
    for (const s of db.submissions) {
      const m = metricsBySlug.get(s.challengeSlug) ?? {
        attempts: 0,
        passed: 0,
        compileErrors: 0,
        totalMs: 0,
        users: new Set<string>(),
        passedUsers: new Set<string>(),
      };
      m.attempts += 1;
      if (s.passed) {
        m.passed += 1;
        m.passedUsers.add(s.userId);
      }
      if (!s.compiled) m.compileErrors += 1;
      m.totalMs += s.durationMs;
      m.users.add(s.userId);
      metricsBySlug.set(s.challengeSlug, m);
    }
  }

  const toMetrics = (slug: string): ContentMetrics => {
    const m = metricsBySlug.get(slug);
    if (!m || m.attempts === 0) {
      return { attempts: 0, passRate: null, dropOffPct: null, avgTimeMs: null, compileErrors: 0 };
    }
    const passRate = Math.round((m.passed / m.attempts) * 100);
    const dropOffPct =
      m.users.size > 0
        ? Math.round(((m.users.size - m.passedUsers.size) / m.users.size) * 100)
        : null;
    return {
      attempts: m.attempts,
      passRate,
      dropOffPct,
      avgTimeMs: Math.round(m.totalMs / m.attempts),
      compileErrors: m.compileErrors,
    };
  };

  // Fetch DB revisions
  const revMap = new Map<string, { version: number; status: string; title: string; ecosystem: string; difficulty: string; points: number }>();
  if (supabase) {
    const { data: revs } = await supabase
      .from("content_revisions")
      .select("entity_type, slug, version, status, title, ecosystem, difficulty, points")
      .order("version", { ascending: false });
    for (const r of revs ?? []) {
      const k = `${r.entity_type}:${r.slug}`;
      if (!revMap.has(k)) {
        revMap.set(k, {
          version: Number(r.version),
          status: String(r.status),
          title: String(r.title),
          ecosystem: String(r.ecosystem ?? ""),
          difficulty: String(r.difficulty ?? "normal"),
          points: Number(r.points ?? 100),
        });
      }
    }
  } else if (db) {
    const sorted = [...db.contentRevisions].sort((a, b) => b.version - a.version);
    for (const r of sorted) {
      const k = `${r.entityType}:${r.slug}`;
      if (!revMap.has(k)) {
        revMap.set(k, {
          version: r.version,
          status: r.status,
          title: r.title,
          ecosystem: r.ecosystem ?? "",
          difficulty: r.difficulty ?? "normal",
          points: r.points,
        });
      }
    }
  }

  const out: AdminContentSummary[] = [];
  const seenKeys = new Set<string>();

  for (const c of getPublishedChallenges()) {
    const type: ContentEntityType = c.is_security_mission ? "mission" : "challenge";
    if (entityType && type !== entityType) continue;
    const key = `${type}:${c.slug}`;
    seenKeys.add(key);
    const rev = revMap.get(key);
    out.push({
      entityType: type,
      slug: c.slug,
      title: rev?.title ?? c.title,
      ecosystem: rev?.ecosystem || c.ecosystem,
      difficulty: rev?.difficulty || c.difficulty,
      points: rev?.points ?? 100,
      latestVersion: rev?.version ?? 1,
      publicationStatus: rev?.status ?? c.publication_status,
      metrics: toMetrics(c.slug),
    });
  }

  if (!entityType || entityType === "course") {
    for (const course of ACADEMY_COURSES) {
      const key = `course:${course.slug}`;
      seenKeys.add(key);
      const rev = revMap.get(key);
      out.push({
        entityType: "course",
        slug: course.slug,
        title: rev?.title ?? course.title,
        ecosystem: course.ecosystemId ?? "multi-chain",
        difficulty: course.difficulty ?? "beginner",
        points: rev?.points ?? 0,
        latestVersion: rev?.version ?? 1,
        publicationStatus: rev?.status ?? "published",
        metrics: toMetrics(course.slug),
      });
    }
  }

  // Include newly created DB-only content revisions
  for (const [key, rev] of revMap.entries()) {
    if (seenKeys.has(key)) continue;
    const [t, slug] = key.split(":") as [ContentEntityType, string];
    if (entityType && t !== entityType) continue;
    out.unshift({
      entityType: t,
      slug,
      title: rev.title,
      ecosystem: rev.ecosystem || "ethereum-evm",
      difficulty: rev.difficulty || "normal",
      points: rev.points,
      latestVersion: rev.version,
      publicationStatus: rev.status,
      metrics: toMetrics(slug),
    });
  }

  return out;
}

export async function getAdminContentRevisions(entityType: ContentEntityType, slug: string) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("content_revisions")
      .select("*")
      .eq("entity_type", entityType)
      .eq("slug", slug)
      .order("version", { ascending: false });
    return (data ?? []).map((r) => ({
      id: String(r.id),
      entityType: r.entity_type as ContentEntityType,
      slug: String(r.slug),
      version: Number(r.version),
      status: String(r.status),
      title: String(r.title),
      ecosystem: r.ecosystem ? String(r.ecosystem) : undefined,
      difficulty: r.difficulty ? String(r.difficulty) : undefined,
      points: Number(r.points ?? 100),
      payload: (r.payload as Record<string, unknown>) ?? {},
      hiddenPayload: (r.hidden_payload as Record<string, unknown>) ?? {},
      authorId: r.author_id ? String(r.author_id) : "",
      publishedAt: r.published_at ? String(r.published_at) : undefined,
      createdAt: String(r.created_at),
    }));
  }

  const db = readDb();
  return db.contentRevisions
    .filter((r) => r.entityType === entityType && r.slug === slug)
    .sort((a, b) => b.version - a.version);
}

export async function saveContentRevision(input: {
  actorId: string;
  entityType: ContentEntityType;
  slug: string;
  title: string;
  ecosystem?: string;
  difficulty?: string;
  points?: number;
  payload: Record<string, unknown>;
  hiddenPayload?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
}) {
  const slug = input.slug.trim().toLowerCase();
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) {
    throw new ConsinzoError("VALIDATION_ERROR", "Slug must be 3-80 lowercase alphanumeric/hyphen chars.", 400);
  }

  const existing = await getAdminContentRevisions(input.entityType, slug);
  const nextVersion = existing.length > 0 ? existing[0]!.version + 1 : 1;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { error } = await supabase.from("content_revisions").insert({
      id,
      entity_type: input.entityType,
      slug,
      version: nextVersion,
      status: "draft",
      title: input.title.trim(),
      ecosystem: input.ecosystem ?? null,
      difficulty: input.difficulty ?? null,
      points: input.points ?? 100,
      payload: input.payload,
      hidden_payload: input.hiddenPayload ?? {},
      author_id: input.actorId,
    });
    if (error) {
      throw new ConsinzoError("CONTENT_SAVE_FAILED", error.message, 500);
    }
  } else {
    const db = readDb();
    db.contentRevisions.unshift({
      id,
      entityType: input.entityType,
      slug,
      version: nextVersion,
      status: "draft",
      title: input.title.trim(),
      ecosystem: input.ecosystem,
      difficulty: input.difficulty,
      points: input.points ?? 100,
      payload: input.payload,
      hiddenPayload: input.hiddenPayload ?? {},
      authorId: input.actorId,
      createdAt: now,
    });
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: "content.revision_saved",
    targetType: input.entityType,
    targetId: `${slug}@v${nextVersion}`,
    afterState: { title: input.title, version: nextVersion, status: "draft" },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { id, entityType: input.entityType, slug, version: nextVersion, status: "draft" };
}

export async function publishOrRollbackContent(input: {
  actorId: string;
  entityType: ContentEntityType;
  slug: string;
  version: number;
  mode: "publish" | "rollback";
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (supabase) {
    const { data: target } = await supabase
      .from("content_revisions")
      .select("*")
      .eq("entity_type", input.entityType)
      .eq("slug", input.slug)
      .eq("version", input.version)
      .maybeSingle();
    if (!target) throw new ConsinzoError("NOT_FOUND", "Content revision not found.", 404);

    await supabase
      .from("content_revisions")
      .update({ status: "archived" })
      .eq("entity_type", input.entityType)
      .eq("slug", input.slug)
      .eq("status", "published");

    await supabase
      .from("content_revisions")
      .update({ status: "published", published_at: now })
      .eq("id", target.id);
  } else {
    const db = readDb();
    const target = db.contentRevisions.find(
      (r) =>
        r.entityType === input.entityType &&
        r.slug === input.slug &&
        r.version === input.version
    );
    if (!target) throw new ConsinzoError("NOT_FOUND", "Content revision not found.", 404);
    for (const r of db.contentRevisions) {
      if (r.entityType === input.entityType && r.slug === input.slug && r.status === "published") {
        r.status = "archived";
      }
    }
    target.status = "published";
    target.publishedAt = now;
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: input.mode === "publish" ? "content.published" : "content.rolled_back",
    targetType: input.entityType,
    targetId: `${input.slug}@v${input.version}`,
    afterState: { version: input.version, status: "published" },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { ok: true, slug: input.slug, version: input.version, status: "published" };
}
