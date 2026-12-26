-- M10: Organiser events — event kinds, in-person venues, schedules, prize pools and an
-- attendee ledger that covers people without a platform account.

ALTER TABLE public.contests
  -- Kind, format, registration mode, capacity, venue, schedule (registration window,
  -- check-in, results, agenda) and prizes (tiers and allotted awards). One document, so the
  -- organiser portal reads and writes an event in a single round trip.
  ADD COLUMN IF NOT EXISTS event_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_contests_organizer_starts
  ON public.contests(organizer_id, starts_at DESC);

CREATE INDEX IF NOT EXISTS idx_contests_event_kind
  ON public.contests((event_details->>'kind'));

CREATE INDEX IF NOT EXISTS idx_contest_announcements_contest_created
  ON public.contest_announcements(contest_id, created_at DESC);

DROP POLICY IF EXISTS "Organizers can update announcements for own contests" ON public.contest_announcements;
CREATE POLICY "Organizers can update announcements for own contests"
  ON public.contest_announcements
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Organizers can delete announcements for own contests" ON public.contest_announcements;
CREATE POLICY "Organizers can delete announcements for own contests"
  ON public.contest_announcements
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
  );

-- The attendee ledger. A row with user_id belongs to a platform account; a row without one
-- is someone the organiser added by hand, imported, or admitted at the door.
-- For rows with user_id, a contest_entries row exists exactly while status = 'confirmed'.
CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id UUID NOT NULL REFERENCES public.contests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  organization TEXT,
  team_name TEXT,
  role TEXT NOT NULL DEFAULT 'participant'
    CHECK (role IN ('participant', 'mentor', 'judge', 'speaker', 'volunteer', 'sponsor', 'guest')),
  status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending', 'confirmed', 'waitlisted', 'cancelled')),
  fee_status TEXT NOT NULL DEFAULT 'not_required'
    CHECK (fee_status IN ('not_required', 'pending', 'paid', 'waived', 'refunded')),
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('platform', 'manual', 'import', 'walk_in')),
  ticket_code TEXT NOT NULL,
  checked_in_at TIMESTAMPTZ,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (contest_id, ticket_code)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_contest_user
  ON public.event_registrations(contest_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_contest_email
  ON public.event_registrations(contest_id, lower(email))
  WHERE email IS NOT NULL AND user_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_event_registrations_contest_status
  ON public.event_registrations(contest_id, status);

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Attendees read own registration" ON public.event_registrations;
CREATE POLICY "Attendees read own registration"
  ON public.event_registrations
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Organizers manage registrations for own events" ON public.event_registrations;
CREATE POLICY "Organizers manage registrations for own events"
  ON public.event_registrations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
    OR public.has_role(ARRAY['super_admin', 'admin', 'platform_admin'])
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.contests c
      WHERE c.id = contest_id AND c.organizer_id = auth.uid()
    )
    OR public.has_role(ARRAY['super_admin', 'admin', 'platform_admin'])
  );
