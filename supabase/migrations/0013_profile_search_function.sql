-- Migration 0013: indexed, ranked developer search in a single database call.
--
-- Self-contained: every column and index it relies on is created here if missing, so it
-- can be applied whether or not 0003, 0010 and 0012 have been run.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS wallet_address TEXT;

-- Substring and typo matching (same definitions as 0010).
CREATE INDEX IF NOT EXISTS idx_profiles_username_trgm
  ON public.profiles USING gin (username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_display_name_trgm
  ON public.profiles USING gin (display_name gin_trgm_ops);
-- "starts with" on the handle: the common case while someone is still typing.
CREATE INDEX IF NOT EXISTS idx_profiles_username_prefix
  ON public.profiles (username text_pattern_ops);
-- Exact wallet lookup.
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_lower
  ON public.profiles (LOWER(wallet_address))
  WHERE wallet_address IS NOT NULL;
-- Top public builders: the empty-query suggestions and the points leaderboard.
CREATE INDEX IF NOT EXISTS idx_profiles_public_points
  ON public.profiles (total_points DESC)
  WHERE is_private = FALSE;

-- Ranks public profiles for a query and returns only the rows that will be shown.
--
-- Matching runs in tiers, cheapest first, and stops as soon as the page is full:
--   1. exact handle / wallet address, then handles starting with the query (btree)
--   2. handle or display name containing the query (trigram index)
--   3. close misspellings (trigram similarity)
-- Most keystrokes are answered by tier 1 alone. Each tier ranks ids only; the wide profile
-- rows (avatars can be inline images) are read just for the rows returned.
-- to_jsonb(p) ->> ... tolerates databases missing the optional profile columns.
CREATE OR REPLACE FUNCTION public.search_profiles(p_query TEXT, p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  handle_extension TEXT,
  city TEXT,
  country TEXT,
  wallet_address TEXT,
  total_points INTEGER,
  challenges_completed INTEGER
)
LANGUAGE plpgsql
STABLE
SET search_path = public, extensions
SET pg_trgm.similarity_threshold = 0.2
AS $$
#variable_conflict use_column
DECLARE
  v_q TEXT := LOWER(BTRIM(COALESCE(p_query, '')));
  v_like TEXT := REPLACE(REPLACE(REPLACE(v_q, '\', '\\'), '%', '\%'), '_', '\_');
  v_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
  v_seen UUID[] := ARRAY[]::UUID[];
  v_ids UUID[];
  v_tier INTEGER;
BEGIN
  FOR v_tier IN 0..3 LOOP
    IF v_tier = 0 THEN
      -- Empty query: top public builders.
      CONTINUE WHEN v_q <> '';
      SELECT COALESCE(ARRAY_AGG(t.id ORDER BY t.pts DESC, t.uname), ARRAY[]::UUID[]) INTO v_ids
      FROM (
        SELECT p.id, p.total_points AS pts, p.username AS uname
        FROM public.profiles p
        WHERE p.is_private = FALSE
        ORDER BY p.total_points DESC
        LIMIT v_limit
      ) t;
    ELSIF v_tier = 1 THEN
      CONTINUE WHEN v_q = '';
      SELECT COALESCE(ARRAY_AGG(t.id ORDER BY t.rnk, t.pts DESC, t.uname), ARRAY[]::UUID[]) INTO v_ids
      FROM (
        SELECT
          p.id,
          (p.username <> v_q AND LOWER(p.wallet_address) IS DISTINCT FROM v_q)::INTEGER AS rnk,
          p.total_points AS pts,
          p.username AS uname
        FROM public.profiles p
        WHERE p.is_private = FALSE
          AND (p.username LIKE v_like || '%' OR LOWER(p.wallet_address) = v_q)
        ORDER BY 2, p.total_points DESC, p.username
        LIMIT v_limit
      ) t;
    ELSIF v_tier = 2 THEN
      -- Trigram indexes need at least three characters to be useful.
      CONTINUE WHEN CHAR_LENGTH(v_q) < 3;
      SELECT COALESCE(ARRAY_AGG(t.id ORDER BY t.rnk, t.pts DESC, t.uname), ARRAY[]::UUID[]) INTO v_ids
      FROM (
        SELECT
          p.id,
          (NOT p.display_name ILIKE v_like || '%')::INTEGER AS rnk,
          p.total_points AS pts,
          p.username AS uname
        FROM public.profiles p
        WHERE p.is_private = FALSE
          AND (p.username ILIKE '%' || v_like || '%' OR p.display_name ILIKE '%' || v_like || '%')
          AND NOT (p.id = ANY (v_seen))
        ORDER BY 2, p.total_points DESC, p.username
        LIMIT v_limit - CARDINALITY(v_seen)
      ) t;
    ELSE
      CONTINUE WHEN CHAR_LENGTH(v_q) < 3;
      SELECT COALESCE(ARRAY_AGG(t.id ORDER BY t.sim DESC, t.pts DESC, t.uname), ARRAY[]::UUID[]) INTO v_ids
      FROM (
        SELECT
          p.id,
          GREATEST(similarity(p.username, v_q), similarity(p.display_name, v_q)) AS sim,
          p.total_points AS pts,
          p.username AS uname
        FROM public.profiles p
        WHERE p.is_private = FALSE
          AND (p.username % v_q OR p.display_name % v_q)
          AND NOT (p.id = ANY (v_seen))
        ORDER BY 2 DESC, p.total_points DESC, p.username
        LIMIT v_limit - CARDINALITY(v_seen)
      ) t;
    END IF;

    RETURN QUERY
    SELECT p.username, p.display_name, p.avatar_url,
           to_jsonb(p) ->> 'handle_extension', to_jsonb(p) ->> 'city', to_jsonb(p) ->> 'country',
           p.wallet_address, p.total_points, p.challenges_completed
    FROM UNNEST(v_ids) WITH ORDINALITY AS u(id, ord)
    JOIN public.profiles p ON p.id = u.id
    ORDER BY u.ord;

    v_seen := v_seen || v_ids;
    EXIT WHEN CARDINALITY(v_seen) >= v_limit;
  END LOOP;
END;
$$;

-- Server-only: the web tier calls this with the service role.
REVOKE ALL ON FUNCTION public.search_profiles(TEXT, INTEGER) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION public.search_profiles(TEXT, INTEGER) FROM anon, authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION public.search_profiles(TEXT, INTEGER) TO service_role;
  END IF;
END;
$$;
