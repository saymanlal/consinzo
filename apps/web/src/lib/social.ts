import type { SupabaseClient } from "@supabase/supabase-js";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "./env";
import { readDb, writeDb, type LocalDatabase, type ProfileReactionKind } from "./store";
import { getSupabaseAdminClient } from "./supabase";

/**
 * Social graph: follows, profile reactions, and the follower / following lists.
 *
 * Read cost is independent of audience size. Follower, following and reaction totals are
 * denormalised onto the profile row and maintained by database triggers (migration 0012),
 * so a profile view reads counters instead of counting edges. Lists are keyset-paged on
 * (created_at, id), which stays a single index range scan however deep a reader scrolls.
 * Writes are idempotent "set" operations, so a retried or double-clicked request can never
 * flip the state back.
 */

export const PROFILE_REACTION_KINDS: ProfileReactionKind[] = [
  "heart",
  "fire",
  "rocket",
  "shield",
  "bolt",
];

export interface ProfileReactionSummary {
  counts: Record<ProfileReactionKind, number>;
  total: number;
  viewerReactions: ProfileReactionKind[];
}

export interface ProfileSocialGraph {
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  reactions: ProfileReactionSummary;
}

export type ConnectionKind = "followers" | "following";

export interface ProfileConnection {
  username: string;
  displayName: string;
  avatarUrl: string;
  handleExtension: string;
  /** Whether the viewer follows this person. Always false for signed-out viewers. */
  isFollowing: boolean;
  /** True when this row is the viewer themself. */
  isViewer: boolean;
}

export interface ProfileConnectionPage {
  items: ProfileConnection[];
  nextCursor: string | null;
}

export const CONNECTIONS_PAGE_SIZE = 20;
const CONNECTIONS_MAX_PAGE_SIZE = 50;
const COMMUNITY_BADGE_ID = "community-favorite";
const COMMUNITY_BADGE_THRESHOLD = 5;

type Row = Record<string, unknown>;

interface SocialCounters {
  followersCount: number;
  followingCount: number;
  counts: Record<ProfileReactionKind, number>;
}

interface SocialTarget {
  id: string;
  isPrivate: boolean;
  /** Raw profile row in Supabase mode, reused so counters are not read twice. */
  row: Row | undefined;
  /** Present when the profile row carries the denormalised counters. */
  counters: SocialCounters | null;
}

export function emptyReactionCounts(): Record<ProfileReactionKind, number> {
  return { heart: 0, fire: 0, rocket: 0, shield: 0, bolt: 0 };
}

function emptyGraph(): ProfileSocialGraph {
  return {
    followersCount: 0,
    followingCount: 0,
    isFollowing: false,
    reactions: { counts: emptyReactionCounts(), total: 0, viewerReactions: [] },
  };
}

function sumCounts(counts: Record<ProfileReactionKind, number>): number {
  return PROFILE_REACTION_KINDS.reduce((acc, kind) => acc + counts[kind], 0);
}

function socialUnavailable(): ConsinzoError {
  return new ConsinzoError(
    "SOCIAL_UNAVAILABLE",
    "Follows and reactions are not enabled on this deployment yet. Apply database migration 0012.",
    503
  );
}

function profilePrivate(): ConsinzoError {
  return new ConsinzoError("PROFILE_PRIVATE", "This profile is private.", 403);
}

/** PostgREST / Postgres codes for "that table or column does not exist". */
function isSchemaMissing(error: { code?: string } | null | undefined): boolean {
  return (
    error?.code === "42P01" ||
    error?.code === "42703" ||
    error?.code === "PGRST204" ||
    error?.code === "PGRST205"
  );
}

function assertWriteOk(error: { code?: string; message?: string } | null) {
  if (!error) return;
  if (isSchemaMissing(error)) throw socialUnavailable();
  throw new ConsinzoError("SOCIAL_WRITE_FAILED", "Could not save that. Try again.", 500);
}

/** Reads the trigger-maintained counters off a profile row, or null before migration 0012. */
export function readSocialCounters(row: Row | null | undefined): SocialCounters | null {
  if (!row || typeof row.followers_count !== "number") return null;
  const raw = (row.reaction_counts ?? {}) as Record<string, unknown>;
  const counts = emptyReactionCounts();
  for (const kind of PROFILE_REACTION_KINDS) {
    const n = Number(raw[kind] ?? 0);
    counts[kind] = Number.isFinite(n) && n > 0 ? n : 0;
  }
  return {
    followersCount: row.followers_count,
    followingCount: typeof row.following_count === "number" ? row.following_count : 0,
    counts,
  };
}

function supabaseOrNull(): SupabaseClient | null {
  return getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
}

async function resolveTarget(
  supabase: SupabaseClient | null,
  username: string
): Promise<SocialTarget> {
  const norm = username.trim().toLowerCase();
  if (supabase) {
    const { data } = await supabase.from("profiles").select("*").eq("username", norm).maybeSingle();
    if (!data) throw new ConsinzoError("NOT_FOUND", "Profile not found.", 404);
    const row = data as Row;
    return {
      id: String(row.id),
      isPrivate: row.is_private === true,
      row,
      counters: readSocialCounters(row),
    };
  }
  const user = readDb().users.find((u) => u.username === norm);
  if (!user) throw new ConsinzoError("NOT_FOUND", "Profile not found.", 404);
  return { id: user.id, isPrivate: user.isPrivate === true, row: undefined, counters: null };
}

/** Fallback for a database that has the social tables (0010) but not the counters (0012). */
async function countEdges(supabase: SupabaseClient, targetUserId: string): Promise<SocialCounters> {
  const [followers, following, reactionRows] = await Promise.all([
    supabase
      .from("profile_follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("following_id", targetUserId),
    supabase
      .from("profile_follows")
      .select("following_id", { count: "exact", head: true })
      .eq("follower_id", targetUserId),
    supabase.from("profile_reactions").select("reaction").eq("target_user_id", targetUserId),
  ]);
  const counts = emptyReactionCounts();
  for (const r of (reactionRows.data as Row[] | null) ?? []) {
    const kind = r.reaction as ProfileReactionKind;
    if (kind in counts) counts[kind] += 1;
  }
  return {
    followersCount: followers.count ?? 0,
    followingCount: following.count ?? 0,
    counts,
  };
}

function localGraph(
  db: LocalDatabase,
  targetUserId: string,
  viewerUserId?: string,
  viewerReactorKey?: string
): ProfileSocialGraph {
  const graph = emptyGraph();
  for (const f of db.follows) {
    if (f.followingUserId === targetUserId) {
      graph.followersCount += 1;
      if (viewerUserId && f.followerUserId === viewerUserId) graph.isFollowing = true;
    }
    if (f.followerUserId === targetUserId) graph.followingCount += 1;
  }
  for (const r of db.reactions) {
    if (r.targetUserId !== targetUserId || !(r.reaction in graph.reactions.counts)) continue;
    graph.reactions.counts[r.reaction] += 1;
    graph.reactions.total += 1;
    if (viewerReactorKey && r.reactorKey === viewerReactorKey) {
      graph.reactions.viewerReactions.push(r.reaction);
    }
  }
  return graph;
}

/**
 * Counters plus the viewer's own relationship to the profile.
 *
 * Pass `profileRow` when the caller has already loaded the profile: the counters are then
 * read from it and no count query is issued. The two viewer lookups are primary-key probes.
 */
export async function getProfileSocialGraph(
  targetUserId: string,
  viewerUserId?: string,
  viewerReactorKey?: string,
  profileRow?: Row | null
): Promise<ProfileSocialGraph> {
  const supabase = supabaseOrNull();
  if (!supabase) return localGraph(readDb(), targetUserId, viewerUserId, viewerReactorKey);

  try {
    const loadCounters = async (): Promise<SocialCounters> => {
      let row = profileRow;
      if (row === undefined) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", targetUserId)
          .maybeSingle();
        row = data as Row | null;
      }
      return readSocialCounters(row) ?? countEdges(supabase, targetUserId);
    };

    const loadIsFollowing = async (): Promise<boolean> => {
      if (!viewerUserId || viewerUserId === targetUserId) return false;
      const { data } = await supabase
        .from("profile_follows")
        .select("follower_id")
        .eq("follower_id", viewerUserId)
        .eq("following_id", targetUserId)
        .maybeSingle();
      return Boolean(data);
    };

    const loadViewerReactions = async (): Promise<ProfileReactionKind[]> => {
      if (!viewerReactorKey) return [];
      const { data } = await supabase
        .from("profile_reactions")
        .select("reaction")
        .eq("target_user_id", targetUserId)
        .eq("reactor_key", viewerReactorKey);
      return ((data as Row[] | null) ?? [])
        .map((r) => r.reaction as ProfileReactionKind)
        .filter((kind) => PROFILE_REACTION_KINDS.includes(kind))
        .slice(0, 1);
    };

    const [counters, isFollowing, viewerReactions] = await Promise.all([
      loadCounters(),
      loadIsFollowing(),
      loadViewerReactions(),
    ]);

    return {
      followersCount: counters.followersCount,
      followingCount: counters.followingCount,
      isFollowing,
      reactions: { counts: counters.counts, total: sumCounts(counters.counts), viewerReactions },
    };
  } catch {
    return emptyGraph();
  }
}

/**
 * Social state for a profile addressed by username: one profile read plus the viewer's two
 * primary-key probes, all the polling endpoint needs.
 */
export async function getProfileSocialState(
  targetUsername: string,
  viewerUserId?: string,
  viewerReactorKey?: string
): Promise<ProfileSocialGraph & { targetUserId: string }> {
  const supabase = supabaseOrNull();
  const target = await resolveTarget(supabase, targetUsername);
  if (target.isPrivate && viewerUserId !== target.id) throw profilePrivate();
  const graph = await getProfileSocialGraph(
    target.id,
    viewerUserId,
    viewerUserId === target.id ? undefined : viewerReactorKey,
    target.row
  );
  return { ...graph, targetUserId: target.id };
}

/** Awards the community badge once a profile has gathered enough followers and reactions. */
async function awardCommunityBadge(
  supabase: SupabaseClient | null,
  userId: string,
  graph: ProfileSocialGraph
) {
  if (graph.followersCount + graph.reactions.total < COMMUNITY_BADGE_THRESHOLD) return;
  if (supabase) {
    // Not awaited: the click's response must not wait on a badge write. The upsert is
    // idempotent and is attempted again on every later follow or reaction.
    void supabase
      .from("user_achievements")
      .upsert(
        { user_id: userId, achievement_id: COMMUNITY_BADGE_ID },
        { onConflict: "user_id,achievement_id", ignoreDuplicates: true }
      )
      .then(
        () => undefined,
        () => undefined
      );
    return;
  }
  const db = readDb();
  if (db.achievements.some((a) => a.userId === userId && a.achievementId === COMMUNITY_BADGE_ID)) {
    return;
  }
  db.achievements.push({
    userId,
    achievementId: COMMUNITY_BADGE_ID,
    awardedAt: new Date().toISOString(),
  });
  writeDb(db);
}

/** Idempotently follows or unfollows `targetUsername` on behalf of `followerUserId`. */
export async function setProfileFollow(
  followerUserId: string,
  targetUsername: string,
  follow: boolean,
  precheck?: Promise<unknown>
): Promise<ProfileSocialGraph> {
  const supabase = supabaseOrNull();
  // `precheck` (the rate limiter) runs alongside the target lookup; both must pass
  // before anything is written.
  const [target] = await Promise.all([resolveTarget(supabase, targetUsername), precheck]);
  if (target.id === followerUserId) {
    throw new ConsinzoError("CANNOT_FOLLOW_SELF", "You cannot follow your own profile.", 400);
  }
  // Unfollowing stays possible after the other person goes private.
  if (follow && target.isPrivate) throw profilePrivate();

  if (supabase) {
    const { error } = follow
      ? await supabase
          .from("profile_follows")
          .upsert(
            { follower_id: followerUserId, following_id: target.id },
            { onConflict: "follower_id,following_id", ignoreDuplicates: true }
          )
      : await supabase
          .from("profile_follows")
          .delete()
          .eq("follower_id", followerUserId)
          .eq("following_id", target.id);
    assertWriteOk(error);
  } else {
    const db = readDb();
    const idx = db.follows.findIndex(
      (f) => f.followerUserId === followerUserId && f.followingUserId === target.id
    );
    if (follow && idx < 0) {
      db.follows.push({
        followerUserId,
        followingUserId: target.id,
        createdAt: new Date().toISOString(),
      });
      writeDb(db);
    } else if (!follow && idx >= 0) {
      db.follows.splice(idx, 1);
      writeDb(db);
    }
  }

  // Leaving a profile that has since gone private must not reveal its counters.
  if (target.isPrivate) return emptyGraph();

  const graph = await getProfileSocialGraph(target.id, followerUserId, `user:${followerUserId}`);
  if (follow) await awardCommunityBadge(supabase, target.id, graph);
  return graph;
}

/**
 * Idempotently sets (`active`) or clears `reactorKey`'s reaction on a profile. A visitor holds
 * at most one reaction per profile.
 */
export async function setProfileReaction(
  targetUsername: string,
  reactorKey: string,
  reaction: ProfileReactionKind,
  active: boolean,
  viewerUserId?: string,
  precheck?: Promise<unknown>
): Promise<ProfileSocialGraph> {
  const supabase = supabaseOrNull();
  const [target] = await Promise.all([resolveTarget(supabase, targetUsername), precheck]);
  if (viewerUserId === target.id) {
    throw new ConsinzoError("CANNOT_REACT_SELF", "You cannot react to your own profile.", 400);
  }
  if (active && target.isPrivate) throw profilePrivate();

  // One reaction per visitor per profile: choosing another kind replaces the previous one.
  if (supabase) {
    if (active) {
      const row = { target_user_id: target.id, reactor_key: reactorKey, reaction };
      // Atomic replace on the (target, reactor) key from migration 0014.
      let { error } = await supabase
        .from("profile_reactions")
        .upsert(row, { onConflict: "target_user_id,reactor_key" });
      if (error?.code === "42P10") {
        // Older schema keyed on (target, reactor, kind): clear the other kinds, then add.
        await supabase
          .from("profile_reactions")
          .delete()
          .eq("target_user_id", target.id)
          .eq("reactor_key", reactorKey)
          .neq("reaction", reaction);
        ({ error } = await supabase
          .from("profile_reactions")
          .upsert(row, {
            onConflict: "target_user_id,reactor_key,reaction",
            ignoreDuplicates: true,
          }));
      }
      assertWriteOk(error);
    } else {
      const { error } = await supabase
        .from("profile_reactions")
        .delete()
        .eq("target_user_id", target.id)
        .eq("reactor_key", reactorKey)
        .eq("reaction", reaction);
      assertWriteOk(error);
    }
  } else {
    const db = readDb();
    const mine = (r: (typeof db.reactions)[number]) =>
      r.targetUserId === target.id && r.reactorKey === reactorKey;
    const before = db.reactions.length;
    const had = db.reactions.some((r) => mine(r) && r.reaction === reaction);
    db.reactions = db.reactions.filter((r) => !mine(r) || (active && r.reaction === reaction));
    if (active && !had) {
      db.reactions.push({
        targetUserId: target.id,
        reactorKey,
        reaction,
        createdAt: new Date().toISOString(),
      });
    }
    if (db.reactions.length !== before || (active && !had)) writeDb(db);
  }

  if (target.isPrivate) return emptyGraph();

  const graph = await getProfileSocialGraph(target.id, viewerUserId, reactorKey);
  if (active) await awardCommunityBadge(supabase, target.id, graph);
  return graph;
}

interface ConnectionCursor {
  createdAt: string;
  id: string;
}

function encodeCursor(cursor: ConnectionCursor): string {
  return Buffer.from(`${cursor.createdAt}|${cursor.id}`, "utf8").toString("base64url");
}

const CURSOR_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T[0-9:.]+(?:Z|[+-]\d{2}:\d{2})$/;
const CURSOR_ID = /^[0-9a-zA-Z-]{1,64}$/;

function decodeCursor(raw: string | null | undefined): ConnectionCursor | null {
  if (!raw) return null;
  try {
    const [createdAt, id] = Buffer.from(raw, "base64url").toString("utf8").split("|");
    // The cursor is interpolated into a PostgREST filter, so only accept exact shapes.
    if (!createdAt || !id || !CURSOR_TIMESTAMP.test(createdAt) || !CURSOR_ID.test(id)) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

/**
 * Preferred path: one `list_profile_connections` call returns the edge page, the profiles on
 * it and the viewer's follow state. Returns null when the function is not installed yet.
 */
async function listConnectionsRpc(
  supabase: SupabaseClient,
  ownerId: string,
  kind: ConnectionKind,
  cursor: ConnectionCursor | null,
  limit: number,
  viewerUserId: string | undefined
): Promise<ProfileConnectionPage | null> {
  const { data, error } = await supabase.rpc("list_profile_connections", {
    p_owner: ownerId,
    p_kind: kind,
    p_viewer: viewerUserId ?? null,
    p_cursor_ts: cursor?.createdAt ?? null,
    p_cursor_id: cursor?.id ?? null,
    p_limit: limit + 1,
  });
  if (error) return null;

  const rows = (data as Row[] | null) ?? [];
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return {
    items: page.map((r) => ({
      username: String(r.username),
      displayName: String(r.display_name ?? r.username),
      avatarUrl: String(r.avatar_url ?? ""),
      handleExtension: String(r.handle_extension ?? ""),
      isFollowing: r.viewer_follows === true,
      isViewer: String(r.id) === viewerUserId,
    })),
    nextCursor:
      last && rows.length > limit
        ? encodeCursor({ createdAt: String(last.created_at), id: String(last.id) })
        : null,
  };
}

/**
 * One page of a profile's followers or following, newest first.
 *
 * Private profiles expose their lists to the owner only. On Supabase a page is a single
 * database call; before migration 0012 it falls back to three indexed queries.
 */
export async function listProfileConnections(
  targetUsername: string,
  kind: ConnectionKind,
  options: { cursor?: string | null; limit?: number; viewerUserId?: string } = {}
): Promise<ProfileConnectionPage> {
  const supabase = supabaseOrNull();
  const target = await resolveTarget(supabase, targetUsername);
  const { viewerUserId } = options;
  if (target.isPrivate && viewerUserId !== target.id) throw profilePrivate();

  const limit = Math.min(
    Math.max(1, Math.trunc(options.limit ?? CONNECTIONS_PAGE_SIZE)),
    CONNECTIONS_MAX_PAGE_SIZE
  );
  const cursor = decodeCursor(options.cursor);

  if (supabase) {
    const viaRpc = await listConnectionsRpc(supabase, target.id, kind, cursor, limit, viewerUserId);
    if (viaRpc) return viaRpc;

    const ownerCol = kind === "followers" ? "following_id" : "follower_id";
    const otherCol = kind === "followers" ? "follower_id" : "following_id";

    let query = supabase
      .from("profile_follows")
      .select(`${otherCol}, created_at`)
      .eq(ownerCol, target.id)
      .order("created_at", { ascending: false })
      .order(otherCol, { ascending: false })
      .limit(limit + 1);
    if (cursor) {
      query = query.or(
        `created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",${otherCol}.lt.${cursor.id})`
      );
    }
    const { data: edgeRows, error } = await query;
    if (error) {
      if (isSchemaMissing(error)) return { items: [], nextCursor: null };
      throw new ConsinzoError("SOCIAL_READ_FAILED", "Could not load this list. Try again.", 500);
    }

    const edges = ((edgeRows as Row[] | null) ?? []).map((r) => ({
      id: String(r[otherCol]),
      createdAt: String(r.created_at),
    }));
    const page = edges.slice(0, limit);
    if (page.length === 0) return { items: [], nextCursor: null };
    const ids = page.map((e) => e.id);

    const [{ data: profileRows }, { data: viewerRows }] = await Promise.all([
      supabase.from("profiles").select("*").in("id", ids),
      viewerUserId
        ? supabase
            .from("profile_follows")
            .select("following_id")
            .eq("follower_id", viewerUserId)
            .in("following_id", ids)
        : Promise.resolve({ data: [] as Row[] }),
    ]);

    const byId = new Map(((profileRows as Row[] | null) ?? []).map((p) => [String(p.id), p]));
    const viewerFollows = new Set(
      ((viewerRows as Row[] | null) ?? []).map((r) => String(r.following_id))
    );

    const items: ProfileConnection[] = [];
    for (const edge of page) {
      const p = byId.get(edge.id);
      if (!p) continue;
      items.push({
        username: String(p.username),
        displayName: String(p.display_name ?? p.username),
        avatarUrl: String(p.avatar_url ?? ""),
        handleExtension: String(p.handle_extension ?? ""),
        isFollowing: viewerFollows.has(edge.id),
        isViewer: edge.id === viewerUserId,
      });
    }
    const last = page[page.length - 1]!;
    return { items, nextCursor: edges.length > limit ? encodeCursor(last) : null };
  }

  const db = readDb();
  const edges = db.follows
    .filter((f) =>
      kind === "followers" ? f.followingUserId === target.id : f.followerUserId === target.id
    )
    .map((f) => ({
      id: kind === "followers" ? f.followerUserId : f.followingUserId,
      createdAt: f.createdAt,
    }))
    .sort((a, b) =>
      a.createdAt === b.createdAt ? (a.id < b.id ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1
    );
  const start = cursor
    ? edges.findIndex(
        (e) =>
          e.createdAt < cursor.createdAt || (e.createdAt === cursor.createdAt && e.id < cursor.id)
      )
    : 0;
  const remaining = start < 0 ? [] : edges.slice(start);
  const page = remaining.slice(0, limit);

  const usersById = new Map(db.users.map((u) => [u.id, u]));
  const viewerFollows = new Set(
    viewerUserId
      ? db.follows.filter((f) => f.followerUserId === viewerUserId).map((f) => f.followingUserId)
      : []
  );
  const items: ProfileConnection[] = [];
  for (const edge of page) {
    const u = usersById.get(edge.id);
    if (!u) continue;
    items.push({
      username: u.username,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl ?? "",
      handleExtension: u.handleExtension ?? "",
      isFollowing: viewerFollows.has(edge.id),
      isViewer: edge.id === viewerUserId,
    });
  }
  const last = page[page.length - 1];
  return {
    items,
    nextCursor: last && remaining.length > limit ? encodeCursor(last) : null,
  };
}

/** Switches a profile between public and private. */
export async function setProfilePrivacy(userId: string, isPrivate: boolean): Promise<boolean> {
  const supabase = supabaseOrNull();
  if (supabase) {
    const { error } = await supabase
      .from("profiles")
      .update({ is_private: isPrivate, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (error) {
      if (isSchemaMissing(error)) {
        throw new ConsinzoError(
          "PRIVACY_UNAVAILABLE",
          "Profile visibility is not enabled on this deployment yet. Apply database migration 0012.",
          503
        );
      }
      throw new ConsinzoError("PRIVACY_UPDATE_FAILED", "Could not update visibility.", 500);
    }
    return isPrivate;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new ConsinzoError("NOT_FOUND", "User not found.", 404);
  user.isPrivate = isPrivate;
  writeDb(db);
  return isPrivate;
}
