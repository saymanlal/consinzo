import crypto from "node:crypto";
import { ConsinzoError, type RoleName } from "@consinzo/shared";
import { hashPassword } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";
import { ADMIN_IMPERSONATION_TTL_MS, revokeAllAdminSessionsForUser } from "./session";

export interface AdminUserSummary {
  id: string;
  email: string;
  username: string;
  displayName: string;
  roles: RoleName[];
  status: "active" | "suspended" | "banned" | "deleted";
  authProvider: string;
  walletAddress: string | null;
  totalPoints: number;
  challengesCompleted: number;
  securityMissionsCompleted: number;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface AdminUserListQuery {
  q?: string;
  role?: string;
  status?: string;
  authProvider?: string;
  sortBy?: "createdAt" | "totalPoints" | "username" | "lastLoginAt";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

async function isLastSuperAdmin(userId: string): Promise<boolean> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: roleRow } = await supabase
      .from("roles")
      .select("id")
      .eq("name", "super_admin")
      .maybeSingle();
    if (!roleRow) return false;
    const { data: rows } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role_id", roleRow.id);
    const ids = (rows ?? []).map((r) => String(r.user_id));
    return ids.length <= 1 && ids.includes(userId);
  }
  const db = readDb();
  const supers = db.users.filter((u) => u.roles.includes("super_admin") && u.status !== "deleted");
  return supers.length <= 1 && supers[0]?.id === userId;
}

export async function listAdminUsers(
  query: AdminUserListQuery
): Promise<{ items: AdminUserSummary[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
  const q = query.q?.trim().toLowerCase() ?? "";
  const sortBy = query.sortBy ?? "createdAt";
  const sortDir = query.sortDir ?? "desc";

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const sortColMap: Record<NonNullable<AdminUserListQuery["sortBy"]>, string> = {
      createdAt: "created_at",
      totalPoints: "total_points",
      username: "username",
      lastLoginAt: "last_login_at",
    };

    let req = supabase
      .from("profiles")
      .select(
        "id, username, display_name, total_points, challenges_completed, security_missions_completed, status, last_login_at, last_seen_at, created_at, user_roles(roles(name))",
        { count: "exact" }
      )
      .order(sortColMap[sortBy], { ascending: sortDir === "asc", nullsFirst: false });

    if (query.status) req = req.eq("status", query.status);
    if (q) {
      req = req.or(`username.ilike.%${q}%,display_name.ilike.%${q}%`);
    }

    const from = (page - 1) * pageSize;
    const { data, count, error } = await req.range(from, from + pageSize - 1);
    if (error) {
      console.error("[consinzo-admin-users]", error.code, error.message);
      return { items: [], total: 0, page, pageSize };
    }

    const items: AdminUserSummary[] = (data ?? [])
      .map((row) => {
        const roleList = (
          (row.user_roles as Array<{ roles: { name?: string } | Array<{ name?: string }> | null }>) ??
          []
        )
          .map((r) => (Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name))
          .filter((n): n is RoleName => Boolean(n));
        return {
          id: String(row.id),
          email: "",
          username: String(row.username),
          displayName: String(row.display_name),
          roles: roleList.length > 0 ? roleList : (["developer"] as RoleName[]),
          status: (row.status as AdminUserSummary["status"]) ?? "active",
          authProvider: "password",
          walletAddress: null,
          totalPoints: Number(row.total_points ?? 0),
          challengesCompleted: Number(row.challenges_completed ?? 0),
          securityMissionsCompleted: Number(row.security_missions_completed ?? 0),
          lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
          lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : null,
          createdAt: String(row.created_at),
        };
      })
      .filter((u) => !query.role || u.roles.includes(query.role as RoleName));

    return { items, total: count ?? items.length, page, pageSize };
  }

  const db = readDb();
  const filtered = db.users.filter((u) => {
    const status = u.status ?? "active";
    const provider = u.authProvider ?? "password";
    if (query.status && status !== query.status) return false;
    if (query.role && !u.roles.includes(query.role as RoleName)) return false;
    if (query.authProvider && provider !== query.authProvider) return false;
    if (q) {
      const hay = [u.username, u.displayName, u.email, u.walletAddress ?? ""]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    if (sortBy === "totalPoints") return (a.totalPoints - b.totalPoints) * dir;
    if (sortBy === "username") return a.username.localeCompare(b.username) * dir;
    if (sortBy === "lastLoginAt") {
      return (a.lastLoginAt ?? "").localeCompare(b.lastLoginAt ?? "") * dir;
    }
    return a.createdAt.localeCompare(b.createdAt) * dir;
  });

  const start = (page - 1) * pageSize;
  const items: AdminUserSummary[] = filtered.slice(start, start + pageSize).map((u) => ({
    id: u.id,
    email: u.email,
    username: u.username,
    displayName: u.displayName,
    roles: u.roles,
    status: u.status ?? "active",
    authProvider: u.authProvider ?? "password",
    walletAddress: u.walletAddress ?? null,
    totalPoints: u.totalPoints,
    challengesCompleted: u.challengesCompleted,
    securityMissionsCompleted: u.securityMissionsCompleted,
    lastLoginAt: u.lastLoginAt ?? null,
    lastSeenAt: u.lastSeenAt ?? null,
    createdAt: u.createdAt,
  }));

  return { items, total: filtered.length, page, pageSize };
}

export async function getAdminUserDetail(userId: string) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const [
      { data: profile },
      { data: authRes },
      { data: roleRows },
      { data: submissions },
      { data: adjustments },
      { data: achievements },
      { data: adminSessions },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.auth.admin.getUserById(userId),
      supabase.from("user_roles").select("roles(name)").eq("user_id", userId),
      supabase
        .from("submissions")
        .select("id, challenge_id, status, score, passed, duration_ms, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25),
      supabase
        .from("point_adjustments")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("user_achievements")
        .select("achievement_id, awarded_at")
        .eq("user_id", userId),
      supabase
        .from("admin_sessions")
        .select("id, ip_address, user_agent, expires_at, revoked_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    if (!profile) return null;
    const roles = ((roleRows ?? []) as Array<{ roles: { name?: string } | Array<{ name?: string }> | null }>)
      .map((r) => (Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name))
      .filter((n): n is RoleName => Boolean(n));

    return {
      user: {
        id: String(profile.id),
        email: authRes?.user?.email ?? "",
        username: String(profile.username),
        displayName: String(profile.display_name),
        bio: String(profile.bio ?? ""),
        city: profile.city ? String(profile.city) : "",
        country: profile.country ? String(profile.country) : "",
        roles: roles.length > 0 ? roles : (["developer"] as RoleName[]),
        status: (profile.status as string) ?? "active",
        suspendedUntil: profile.suspended_until ? String(profile.suspended_until) : null,
        banReason: profile.ban_reason ? String(profile.ban_reason) : null,
        authProvider: String(authRes?.user?.app_metadata?.provider ?? "password"),
        walletAddress: (authRes?.user?.user_metadata?.wallet_address as string) ?? null,
        totalPoints: Number(profile.total_points ?? 0),
        challengesCompleted: Number(profile.challenges_completed ?? 0),
        securityMissionsCompleted: Number(profile.security_missions_completed ?? 0),
        lastLoginAt: profile.last_login_at ? String(profile.last_login_at) : null,
        lastLoginIp: profile.last_login_ip ? String(profile.last_login_ip) : null,
        lastSeenAt: profile.last_seen_at ? String(profile.last_seen_at) : null,
        utmSource: profile.utm_source ? String(profile.utm_source) : null,
        referrer: profile.referrer ? String(profile.referrer) : null,
        createdAt: String(profile.created_at),
      },
      submissions: submissions ?? [],
      pointAdjustments: adjustments ?? [],
      certificates: achievements ?? [],
      sessions: adminSessions ?? [],
    };
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;

  const submissions = db.submissions
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 25);
  const pointAdjustments = db.pointAdjustments
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);
  const certificates = db.achievements.filter((a) => a.userId === userId);
  const sessions = db.adminSessions
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      bio: user.bio,
      city: user.city ?? "",
      country: user.country ?? "",
      roles: user.roles,
      status: user.status ?? "active",
      suspendedUntil: user.suspendedUntil ?? null,
      banReason: user.banReason ?? null,
      authProvider: user.authProvider ?? "password",
      walletAddress: user.walletAddress ?? null,
      totalPoints: user.totalPoints,
      challengesCompleted: user.challengesCompleted,
      securityMissionsCompleted: user.securityMissionsCompleted,
      lastLoginAt: user.lastLoginAt ?? null,
      lastLoginIp: user.lastLoginIp ?? null,
      lastSeenAt: user.lastSeenAt ?? null,
      utmSource: user.utmSource ?? null,
      referrer: user.referrer ?? null,
      createdAt: user.createdAt,
    },
    submissions,
    pointAdjustments,
    certificates,
    sessions,
  };
}

export async function inviteUserByAdmin(input: {
  actorId: string;
  email: string;
  username: string;
  displayName: string;
  role: RoleName;
  ipAddress: string;
  userAgent: string;
}) {
  const normEmail = input.email.trim().toLowerCase();
  const normUsername = input.username.trim().toLowerCase();
  const tempPassword = crypto.randomBytes(16).toString("base64url");

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: created, error } = await supabase.auth.admin.createUser({
      email: normEmail,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { username: normUsername, display_name: input.displayName.trim() },
    });
    if (error || !created.user) {
      throw new ConsinzoError("INVITE_FAILED", error?.message ?? "Could not create user.", 400);
    }
    const userId = created.user.id;
    await supabase.from("profiles").upsert({
      id: userId,
      username: normUsername,
      display_name: input.displayName.trim(),
      status: "active",
    });
    const { data: roleRow } = await supabase
      .from("roles")
      .select("id")
      .eq("name", input.role)
      .maybeSingle();
    if (roleRow) {
      await supabase
        .from("user_roles")
        .upsert({ user_id: userId, role_id: roleRow.id, granted_by: input.actorId });
    }
    await recordAdminAudit({
      actorId: input.actorId,
      action: "user.invited",
      targetType: "profile",
      targetId: userId,
      afterState: { email: normEmail, username: normUsername, role: input.role },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { id: userId, email: normEmail, username: normUsername, role: input.role };
  }

  const db = readDb();
  if (db.users.some((u) => u.email === normEmail)) {
    throw new ConsinzoError("EMAIL_EXISTS", "An account with this email already exists.", 409);
  }
  if (db.users.some((u) => u.username === normUsername)) {
    throw new ConsinzoError("USERNAME_EXISTS", "This username is already taken.", 409);
  }
  const id = crypto.randomUUID();
  db.users.push({
    id,
    email: normEmail,
    username: normUsername,
    displayName: input.displayName.trim(),
    bio: "",
    githubUrl: "",
    websiteUrl: "",
    passwordHash: hashPassword(tempPassword),
    authProvider: "password",
    roles: [input.role],
    status: "active",
    totalPoints: 0,
    challengesCompleted: 0,
    securityMissionsCompleted: 0,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  await recordAdminAudit({
    actorId: input.actorId,
    action: "user.invited",
    targetType: "profile",
    targetId: id,
    afterState: { email: normEmail, username: normUsername, role: input.role },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { id, email: normEmail, username: normUsername, role: input.role };
}

export async function editUserByAdmin(input: {
  actorId: string;
  userId: string;
  displayName?: string;
  bio?: string;
  city?: string;
  country?: string;
  isPrivate?: boolean;
  ipAddress: string;
  userAgent: string;
}) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: before } = await supabase
      .from("profiles")
      .select("display_name, bio, city, country, is_private")
      .eq("id", input.userId)
      .maybeSingle();
    if (!before) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.displayName !== undefined) patch.display_name = input.displayName.trim();
    if (input.bio !== undefined) patch.bio = input.bio;
    if (input.city !== undefined) patch.city = input.city;
    if (input.country !== undefined) patch.country = input.country;
    if (input.isPrivate !== undefined) patch.is_private = input.isPrivate;

    await supabase.from("profiles").update(patch).eq("id", input.userId);
    await recordAdminAudit({
      actorId: input.actorId,
      action: "user.edited",
      targetType: "profile",
      targetId: input.userId,
      beforeState: before as Record<string, unknown>,
      afterState: patch,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true };
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  const before = {
    displayName: user.displayName,
    bio: user.bio,
    city: user.city,
    country: user.country,
    isPrivate: user.isPrivate,
  };
  if (input.displayName !== undefined) user.displayName = input.displayName.trim();
  if (input.bio !== undefined) user.bio = input.bio;
  if (input.city !== undefined) user.city = input.city;
  if (input.country !== undefined) user.country = input.country;
  if (input.isPrivate !== undefined) user.isPrivate = input.isPrivate;
  writeDb(db);

  await recordAdminAudit({
    actorId: input.actorId,
    action: "user.edited",
    targetType: "profile",
    targetId: input.userId,
    beforeState: before,
    afterState: {
      displayName: user.displayName,
      bio: user.bio,
      city: user.city,
      country: user.country,
      isPrivate: user.isPrivate,
    },
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true };
}

export async function moderateUserByAdmin(input: {
  actorId: string;
  userId: string;
  action: "suspend" | "ban" | "restore" | "force_logout" | "password_reset" | "delete_anonymise";
  reason?: string;
  suspendedUntil?: string;
  ipAddress: string;
  userAgent: string;
}) {
  if (
    (input.action === "ban" || input.action === "suspend" || input.action === "delete_anonymise") &&
    input.userId === input.actorId
  ) {
    throw new ConsinzoError("FORBIDDEN", "You cannot perform this action on your own account.", 403);
  }
  if (
    (input.action === "ban" || input.action === "suspend" || input.action === "delete_anonymise") &&
    (await isLastSuperAdmin(input.userId))
  ) {
    throw new ConsinzoError("FORBIDDEN", "Cannot disable or delete the last super_admin.", 403);
  }

  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;

  if (input.action === "force_logout") {
    await revokeAllAdminSessionsForUser(input.userId);
    if (supabase) {
      await supabase.auth.admin.signOut(input.userId).catch(() => undefined);
    }
    await recordAdminAudit({
      actorId: input.actorId,
      action: "user.force_logout",
      targetType: "profile",
      targetId: input.userId,
      reason: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, action: input.action };
  }

  if (input.action === "password_reset") {
    let resetTriggered = false;
    if (supabase) {
      const { data: authRes } = await supabase.auth.admin.getUserById(input.userId);
      if (authRes?.user?.email) {
        await supabase.auth.admin.generateLink({
          type: "recovery",
          email: authRes.user.email,
        });
        resetTriggered = true;
      }
    } else {
      const db = readDb();
      const user = db.users.find((u) => u.id === input.userId);
      if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
      resetTriggered = true;
    }
    await recordAdminAudit({
      actorId: input.actorId,
      action: "user.password_reset_sent",
      targetType: "profile",
      targetId: input.userId,
      reason: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, action: input.action, resetTriggered };
  }

  if (supabase) {
    const { data: before } = await supabase
      .from("profiles")
      .select("status, suspended_until, ban_reason, username")
      .eq("id", input.userId)
      .maybeSingle();
    if (!before) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);

    if (input.action === "suspend") {
      await supabase
        .from("profiles")
        .update({
          status: "suspended",
          suspended_until: input.suspendedUntil ?? null,
          ban_reason: input.reason ?? "Suspended by administrator",
        })
        .eq("id", input.userId);
      await revokeAllAdminSessionsForUser(input.userId);
    } else if (input.action === "ban") {
      await supabase
        .from("profiles")
        .update({
          status: "banned",
          suspended_until: null,
          ban_reason: input.reason ?? "Banned by administrator",
        })
        .eq("id", input.userId);
      await revokeAllAdminSessionsForUser(input.userId);
    } else if (input.action === "restore") {
      await supabase
        .from("profiles")
        .update({ status: "active", suspended_until: null, ban_reason: null })
        .eq("id", input.userId);
    } else if (input.action === "delete_anonymise") {
      const anonHandle = `deleted_${input.userId.slice(0, 8)}`;
      await supabase
        .from("profiles")
        .update({
          status: "deleted",
          username: anonHandle,
          display_name: "Deleted User",
          bio: "",
          github_url: null,
          website_url: null,
          avatar_url: null,
          deleted_at: now,
        })
        .eq("id", input.userId);
      await revokeAllAdminSessionsForUser(input.userId);
    }

    await recordAdminAudit({
      actorId: input.actorId,
      action: `user.${input.action}`,
      targetType: "profile",
      targetId: input.userId,
      beforeState: before as Record<string, unknown>,
      afterState: { action: input.action, reason: input.reason },
      reason: input.reason,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { ok: true, action: input.action };
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  const before = {
    status: user.status ?? "active",
    suspendedUntil: user.suspendedUntil,
    banReason: user.banReason,
  };

  if (input.action === "suspend") {
    user.status = "suspended";
    user.suspendedUntil = input.suspendedUntil;
    user.banReason = input.reason ?? "Suspended by administrator";
    writeDb(db);
    await revokeAllAdminSessionsForUser(input.userId);
  } else if (input.action === "ban") {
    user.status = "banned";
    user.suspendedUntil = undefined;
    user.banReason = input.reason ?? "Banned by administrator";
    writeDb(db);
    await revokeAllAdminSessionsForUser(input.userId);
  } else if (input.action === "restore") {
    user.status = "active";
    user.suspendedUntil = undefined;
    user.banReason = undefined;
    writeDb(db);
  } else if (input.action === "delete_anonymise") {
    user.status = "deleted";
    user.deletedAt = now;
    user.email = `deleted+${user.id}@anonymised.local`;
    user.username = `deleted_${user.id.slice(0, 8)}`;
    user.displayName = "Deleted User";
    user.bio = "";
    user.githubUrl = "";
    user.websiteUrl = "";
    user.walletAddress = undefined;
    user.phone = undefined;
    user.passwordHash = "";
    writeDb(db);
    await revokeAllAdminSessionsForUser(input.userId);
  }

  await recordAdminAudit({
    actorId: input.actorId,
    action: `user.${input.action}`,
    targetType: "profile",
    targetId: input.userId,
    beforeState: before,
    afterState: { status: user.status, reason: input.reason },
    reason: input.reason,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { ok: true, action: input.action };
}

export async function adjustUserPointsByAdmin(input: {
  actorId: string;
  userId: string;
  delta: number;
  reason: string;
  ipAddress: string;
  userAgent: string;
}) {
  if (!Number.isInteger(input.delta) || input.delta === 0) {
    throw new ConsinzoError("VALIDATION_ERROR", "Point delta must be a non-zero integer.", 400);
  }
  if (input.reason.trim().length < 3) {
    throw new ConsinzoError("VALIDATION_ERROR", "A reason (min 3 characters) is required.", 400);
  }

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("total_points")
      .eq("id", input.userId)
      .maybeSingle();
    if (!profile) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
    const beforePoints = Number(profile.total_points ?? 0);
    const afterPoints = Math.max(0, beforePoints + input.delta);

    await Promise.all([
      supabase.from("profiles").update({ total_points: afterPoints }).eq("id", input.userId),
      supabase.from("point_adjustments").insert({
        user_id: input.userId,
        actor_id: input.actorId,
        delta: input.delta,
        reason: input.reason.trim(),
      }),
    ]);

    await recordAdminAudit({
      actorId: input.actorId,
      action: "user.points_adjusted",
      targetType: "profile",
      targetId: input.userId,
      beforeState: { totalPoints: beforePoints },
      afterState: { totalPoints: afterPoints, delta: input.delta },
      reason: input.reason.trim(),
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { beforePoints, afterPoints };
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  const beforePoints = user.totalPoints;
  const afterPoints = Math.max(0, beforePoints + input.delta);
  user.totalPoints = afterPoints;
  db.pointAdjustments.unshift({
    id: crypto.randomUUID(),
    userId: input.userId,
    actorId: input.actorId,
    delta: input.delta,
    reason: input.reason.trim(),
    createdAt: new Date().toISOString(),
  });
  writeDb(db);

  await recordAdminAudit({
    actorId: input.actorId,
    action: "user.points_adjusted",
    targetType: "profile",
    targetId: input.userId,
    beforeState: { totalPoints: beforePoints },
    afterState: { totalPoints: afterPoints, delta: input.delta },
    reason: input.reason.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { beforePoints, afterPoints };
}

export async function startReadOnlyImpersonation(input: {
  adminId: string;
  targetUserId: string;
  reason: string;
  ipAddress: string;
  userAgent: string;
}) {
  const id = crypto.randomUUID();
  const nowMs = Date.now();
  const expiresAt = new Date(nowMs + ADMIN_IMPERSONATION_TTL_MS).toISOString();
  const createdAt = new Date(nowMs).toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: target } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("id", input.targetUserId)
      .maybeSingle();
    if (!target) throw new ConsinzoError("NOT_FOUND", "Target user not found.", 404);

    await supabase.from("admin_impersonation_sessions").insert({
      id,
      admin_id: input.adminId,
      target_user_id: input.targetUserId,
      reason: input.reason.trim(),
      expires_at: expiresAt,
    });
    await recordAdminAudit({
      actorId: input.adminId,
      action: "admin.impersonation.started",
      targetType: "profile",
      targetId: input.targetUserId,
      metadata: { impersonationId: id, expiresAt, readOnly: true },
      reason: input.reason.trim(),
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return { id, targetUserId: input.targetUserId, targetUsername: String(target.username), expiresAt };
  }

  const db = readDb();
  const target = db.users.find((u) => u.id === input.targetUserId);
  if (!target) throw new ConsinzoError("NOT_FOUND", "Target user not found.", 404);
  db.adminImpersonationSessions.unshift({
    id,
    adminId: input.adminId,
    targetUserId: input.targetUserId,
    reason: input.reason.trim(),
    expiresAt,
    createdAt,
  });
  writeDb(db);
  await recordAdminAudit({
    actorId: input.adminId,
    action: "admin.impersonation.started",
    targetType: "profile",
    targetId: input.targetUserId,
    metadata: { impersonationId: id, expiresAt, readOnly: true },
    reason: input.reason.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
  return { id, targetUserId: input.targetUserId, targetUsername: target.username, expiresAt };
}

export async function stopReadOnlyImpersonation(input: {
  adminId: string;
  impersonationId: string;
  ipAddress: string;
  userAgent: string;
}) {
  const now = new Date().toISOString();
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase
      .from("admin_impersonation_sessions")
      .update({ revoked_at: now })
      .eq("id", input.impersonationId)
      .eq("admin_id", input.adminId);
  } else {
    const db = readDb();
    const s = db.adminImpersonationSessions.find(
      (x) => x.id === input.impersonationId && x.adminId === input.adminId
    );
    if (s) {
      s.revokedAt = now;
      writeDb(db);
    }
  }
  await recordAdminAudit({
    actorId: input.adminId,
    action: "admin.impersonation.stopped",
    targetType: "admin_impersonation",
    targetId: input.impersonationId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
}
