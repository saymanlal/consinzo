-- Migration 0014: one reaction per visitor per profile.
--
-- Requires 0012 (reaction counters). Safe to re-run.
-- A visitor could previously hold all five reaction kinds on the same profile. The primary
-- key becomes (target_user_id, reactor_key), so picking another kind replaces the old one in
-- a single atomic upsert, and the counter trigger learns to move a count on UPDATE.

-- Keep each visitor's most recent reaction. The DELETE trigger from 0012 keeps the
-- denormalised counters in step while duplicates are removed.
DELETE FROM public.profile_reactions r
USING public.profile_reactions newer
WHERE newer.target_user_id = r.target_user_id
  AND newer.reactor_key = r.reactor_key
  AND (newer.created_at, newer.reaction) > (r.created_at, r.reaction);

ALTER TABLE public.profile_reactions DROP CONSTRAINT IF EXISTS profile_reactions_pkey;
ALTER TABLE public.profile_reactions
  ADD CONSTRAINT profile_reactions_pkey PRIMARY KEY (target_user_id, reactor_key);

CREATE OR REPLACE FUNCTION public.sync_profile_reaction_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.reaction = OLD.reaction AND NEW.target_user_id = OLD.target_user_id THEN
    RETURN NULL;
  END IF;

  IF TG_OP IN ('DELETE', 'UPDATE') THEN
    UPDATE public.profiles
    SET reaction_counts = jsonb_set(
      reaction_counts,
      ARRAY[OLD.reaction],
      to_jsonb(GREATEST(COALESCE((reaction_counts ->> OLD.reaction)::INTEGER, 0) - 1, 0))
    )
    WHERE id = OLD.target_user_id;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    UPDATE public.profiles
    SET reaction_counts = jsonb_set(
      reaction_counts,
      ARRAY[NEW.reaction],
      to_jsonb(COALESCE((reaction_counts ->> NEW.reaction)::INTEGER, 0) + 1)
    )
    WHERE id = NEW.target_user_id;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_reactions_sync_counts ON public.profile_reactions;
CREATE TRIGGER trg_profile_reactions_sync_counts
  AFTER INSERT OR DELETE OR UPDATE ON public.profile_reactions
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_reaction_counts();
