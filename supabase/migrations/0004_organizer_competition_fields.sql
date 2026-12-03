-- M9: Organizer competition lifecycle, rules, and announcements
ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'paused', 'cancelled', 'archived')),
  ADD COLUMN IF NOT EXISTS organization_name TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC',
  ADD COLUMN IF NOT EXISTS min_team_size INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS max_team_size INTEGER NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS eligibility TEXT,
  ADD COLUMN IF NOT EXISTS rules TEXT,
  ADD COLUMN IF NOT EXISTS scoring_method TEXT NOT NULL DEFAULT 'points'
    CHECK (scoring_method IN ('points', 'icpc-penalty'));

CREATE TABLE IF NOT EXISTS public.contest_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id UUID NOT NULL REFERENCES public.contests(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.contest_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read announcements for visible contests"
  ON public.contest_announcements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND (c.visibility = 'public' OR c.organizer_id = auth.uid())
    )
  );

CREATE POLICY "Organizers can insert announcements for own contests"
  ON public.contest_announcements
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  );
