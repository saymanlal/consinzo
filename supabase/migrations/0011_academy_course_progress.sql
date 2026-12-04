-- Migration 0011: Persistent per-course Academy lesson completion & server-graded theory assessment progress

CREATE TABLE IF NOT EXISTS public.academy_course_progress (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_slug TEXT NOT NULL,
  completed_lesson_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  theory_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, course_slug)
);

CREATE INDEX IF NOT EXISTS idx_academy_course_progress_course
  ON public.academy_course_progress (course_slug);

ALTER TABLE public.academy_course_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own academy progress" ON public.academy_course_progress;
CREATE POLICY "Users read own academy progress"
  ON public.academy_course_progress
  FOR SELECT
  USING (auth.uid() = user_id);
