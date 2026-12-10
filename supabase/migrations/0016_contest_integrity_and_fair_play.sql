-- M16: Contest anti-plagiarism fingerprinting, ICPC penalty scoring, and fair-play enforcement

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS fingerprint JSONB;

ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS fair_play JSONB NOT NULL DEFAULT '{"plagiarismCheckEnabled":true,"similarityThreshold":78,"lockSolutionsDuringContest":true,"blockCopyPaste":true,"freezeMinutesBeforeEnd":0}'::jsonb;

ALTER TABLE public.contest_scores
  ADD COLUMN IF NOT EXISTS solved_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS penalty_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_disqualified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS disqualification_reason TEXT;

CREATE TABLE IF NOT EXISTS public.contest_plagiarism_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id UUID NOT NULL REFERENCES public.contests(id) ON DELETE CASCADE,
  challenge_slug TEXT NOT NULL,
  user_a_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_b_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submission_a_id UUID REFERENCES public.submissions(id) ON DELETE SET NULL,
  submission_b_id UUID REFERENCES public.submissions(id) ON DELETE SET NULL,
  similarity_percent INTEGER NOT NULL CHECK (similarity_percent BETWEEN 0 AND 100),
  exact_normalized_match BOOLEAN NOT NULL DEFAULT false,
  shared_hashes INTEGER NOT NULL DEFAULT 0,
  severity TEXT NOT NULL CHECK (severity IN ('high', 'critical')),
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review', 'confirmed_plagiarism', 'dismissed_false_positive')),
  reason TEXT NOT NULL,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contest_plagiarism_flags_contest_status
  ON public.contest_plagiarism_flags (contest_id, status, similarity_percent DESC);

ALTER TABLE public.contest_plagiarism_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizers can view plagiarism flags for own contests"
  ON public.contest_plagiarism_flags
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  );

CREATE POLICY "Organizers can manage plagiarism flags for own contests"
  ON public.contest_plagiarism_flags
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  );
