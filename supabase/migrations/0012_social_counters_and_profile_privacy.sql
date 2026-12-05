-- Migration 0012: profile privacy, O(1) social counters, and keyset-paged follower lists.
--
-- Safe to run on a database where 0010 was never applied: the social tables are created
-- here too (IF NOT EXISTS), so this file alone brings follows and reactions online.

-- ── Social tables (idempotent re-statement of 0010) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profile_follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE TABLE IF NOT EXISTS public.profile_reactions (
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reactor_key TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('heart', 'fire', 'rocket', 'shield', 'bolt')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (target_user_id, reactor_key, reaction)
);

-- Server-only tables: RLS on with no policies, so only the service role can touch them.
ALTER TABLE public.profile_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_reactions ENABLE ROW LEVEL SECURITY;

-- ── Keyset pagination indexes ───────────────────────────────────────────────────────────
-- "Who follows X" and "who does X follow", newest first, each served by one index range
-- scan regardless of how deep the reader has paged.
CREATE INDEX IF NOT EXISTS idx_profile_follows_followers_page
  ON public.profile_follows (following_id, created_at DESC, follower_id DESC);
CREATE INDEX IF NOT EXISTS idx_profile_follows_following_page
  ON public.profile_follows (follower_id, created_at DESC, following_id DESC);
-- Superseded by idx_profile_follows_followers_page (same leading column).
DROP INDEX IF EXISTS public.idx_profile_follows_following;

-- ── Profile columns ─────────────────────────────────────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS followers_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS following_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reaction_counts JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ── Counter guard ───────────────────────────────────────────────────────────────────────
-- Counters are derived data. A direct UPDATE (including one by the profile owner through
-- the "profiles_owner_update" policy) is silently reverted; only the maintenance triggers
-- below, or a session that opts in for a backfill, may change them.
CREATE OR REPLACE FUNCTION public.protect_profile_social_counters()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF pg_trigger_depth() > 1
     OR current_setting('consinzo.social_counter_sync', TRUE) = 'on' THEN
    RETURN NEW;
  END IF;
  NEW.followers_count := OLD.followers_count;
  NEW.following_count := OLD.following_count;
  NEW.reaction_counts := OLD.reaction_counts;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_social_counters ON public.profiles;
CREATE TRIGGER trg_profiles_protect_social_counters
  BEFORE UPDATE OF followers_count, following_count, reaction_counts ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_social_counters();

-- ── Backfill from existing rows ─────────────────────────────────────────────────────────
SELECT set_config('consinzo.social_counter_sync', 'on', FALSE);

UPDATE public.profiles p
SET
  followers_count = (
    SELECT COUNT(*) FROM public.profile_follows f WHERE f.following_id = p.id
  ),
  following_count = (
    SELECT COUNT(*) FROM public.profile_follows f WHERE f.follower_id = p.id
  ),
  reaction_counts = COALESCE(
    (
      SELECT jsonb_object_agg(s.reaction, s.n)
      FROM (
        SELECT r.reaction, COUNT(*) AS n
        FROM public.profile_reactions r
        WHERE r.target_user_id = p.id
        GROUP BY r.reaction
      ) s
    ),
    '{}'::jsonb
  );

SELECT set_config('consinzo.social_counter_sync', 'off', FALSE);

-- ── Counter maintenance ─────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.sync_profile_follow_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_follower UUID;
  v_following UUID;
  v_delta INTEGER;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_follower := NEW.follower_id;
    v_following := NEW.following_id;
    v_delta := 1;
  ELSE
    v_follower := OLD.follower_id;
    v_following := OLD.following_id;
    v_delta := -1;
  END IF;

  -- Lock both rows in a stable order so two users following each other at the same
  -- instant cannot deadlock.
  PERFORM 1 FROM public.profiles
  WHERE id IN (v_follower, v_following)
  ORDER BY id
  FOR UPDATE;

  UPDATE public.profiles
  SET followers_count = GREATEST(followers_count + v_delta, 0)
  WHERE id = v_following;

  UPDATE public.profiles
  SET following_count = GREATEST(following_count + v_delta, 0)
  WHERE id = v_follower;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_follows_sync_counts ON public.profile_follows;
CREATE TRIGGER trg_profile_follows_sync_counts
  AFTER INSERT OR DELETE ON public.profile_follows
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_follow_counts();

CREATE OR REPLACE FUNCTION public.sync_profile_reaction_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_target UUID;
  v_kind TEXT;
  v_delta INTEGER;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_target := NEW.target_user_id;
    v_kind := NEW.reaction;
    v_delta := 1;
  ELSE
    v_target := OLD.target_user_id;
    v_kind := OLD.reaction;
    v_delta := -1;
  END IF;

  UPDATE public.profiles
  SET reaction_counts = jsonb_set(
    reaction_counts,
    ARRAY[v_kind],
    to_jsonb(GREATEST(COALESCE((reaction_counts ->> v_kind)::INTEGER, 0) + v_delta, 0))
  )
  WHERE id = v_target;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_reactions_sync_counts ON public.profile_reactions;
CREATE TRIGGER trg_profile_reactions_sync_counts
  AFTER INSERT OR DELETE ON public.profile_reactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_reaction_counts();

-- ── Follower / following page in one round trip ─────────────────────────────────────────
-- Returns one keyset page of edges joined to the profiles on it, plus whether p_viewer
-- follows each of them. The row-value comparison lets Postgres walk the paging index from
-- the cursor and stop after p_limit rows, so page N costs the same as page 1.
-- to_jsonb(p) ->> ... keeps the function valid on databases missing optional profile columns.
CREATE OR REPLACE FUNCTION public.list_profile_connections(
  p_owner UUID,
  p_kind TEXT,
  p_viewer UUID DEFAULT NULL,
  p_cursor_ts TIMESTAMPTZ DEFAULT NULL,
  p_cursor_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  created_at TIMESTAMPTZ,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  handle_extension TEXT,
  viewer_follows BOOLEAN
)
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_ts TIMESTAMPTZ := COALESCE(p_cursor_ts, 'infinity'::TIMESTAMPTZ);
  v_id UUID := COALESCE(p_cursor_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::UUID);
  v_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 20), 1), 51);
BEGIN
  IF p_kind = 'followers' THEN
    RETURN QUERY
    SELECT
      p.id,
      e.created_at,
      p.username,
      p.display_name,
      to_jsonb(p) ->> 'avatar_url',
      to_jsonb(p) ->> 'handle_extension',
      p_viewer IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.profile_follows v
        WHERE v.follower_id = p_viewer AND v.following_id = p.id
      )
    FROM (
      SELECT f.follower_id AS other_id, f.created_at
      FROM public.profile_follows f
      WHERE f.following_id = p_owner
        AND (f.created_at, f.follower_id) < (v_ts, v_id)
      ORDER BY f.created_at DESC, f.follower_id DESC
      LIMIT v_limit
    ) e
    JOIN public.profiles p ON p.id = e.other_id
    ORDER BY e.created_at DESC, e.other_id DESC;
  ELSIF p_kind = 'following' THEN
    RETURN QUERY
    SELECT
      p.id,
      e.created_at,
      p.username,
      p.display_name,
      to_jsonb(p) ->> 'avatar_url',
      to_jsonb(p) ->> 'handle_extension',
      p_viewer IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.profile_follows v
        WHERE v.follower_id = p_viewer AND v.following_id = p.id
      )
    FROM (
      SELECT f.following_id AS other_id, f.created_at
      FROM public.profile_follows f
      WHERE f.follower_id = p_owner
        AND (f.created_at, f.following_id) < (v_ts, v_id)
      ORDER BY f.created_at DESC, f.following_id DESC
      LIMIT v_limit
    ) e
    JOIN public.profiles p ON p.id = e.other_id
    ORDER BY e.created_at DESC, e.other_id DESC;
  ELSE
    RAISE EXCEPTION 'p_kind must be followers or following';
  END IF;
END;
$$;

-- Server-only: the web tier enforces profile privacy before calling this.
REVOKE ALL ON FUNCTION public.list_profile_connections(UUID, TEXT, UUID, TIMESTAMPTZ, UUID, INTEGER)
  FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION public.list_profile_connections(UUID, TEXT, UUID, TIMESTAMPTZ, UUID, INTEGER)
      FROM anon, authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.list_profile_connections(UUID, TEXT, UUID, TIMESTAMPTZ, UUID, INTEGER)
      TO service_role;
  END IF;
END;
$$;

-- ── Privacy at the row level ────────────────────────────────────────────────────────────
-- A private profile row is readable only by its owner when queried with the anon or a
-- user key. The web server reads through the service role and applies the same rule.
DROP POLICY IF EXISTS "profiles_public_read" ON public.profiles;
CREATE POLICY "profiles_public_read" ON public.profiles
  FOR SELECT USING (is_private = FALSE OR auth.uid() = id);
