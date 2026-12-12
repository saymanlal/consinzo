-- Migration 0018: Super Admin Phase 2 — Content Versioning, Runner Telemetry/Controls, Support, Feature Flags & Data Exports

-- 1. Versioned content drafts & published snapshots (challenges, security missions, courses)
CREATE TABLE IF NOT EXISTS public.content_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('challenge', 'mission', 'course')),
  slug TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  title TEXT NOT NULL,
  ecosystem TEXT,
  difficulty TEXT,
  points INTEGER NOT NULL DEFAULT 100,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Hidden tests and reference solutions live strictly in hidden_payload (service_role only)
  hidden_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, slug, version)
);

CREATE INDEX IF NOT EXISTS idx_content_revisions_lookup
  ON public.content_revisions (entity_type, slug, version DESC);

-- 2. Runner health telemetry (queue depth, latency, failures, timeouts)
CREATE TABLE IF NOT EXISTS public.runner_health_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ecosystem TEXT NOT NULL,
  runner_name TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_guest BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL CHECK (status IN ('ok', 'compile_error', 'test_failure', 'timeout', 'runner_error', 'killed')),
  duration_ms INTEGER NOT NULL DEFAULT 0,
  queue_depth INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_runner_health_ecosystem_time
  ON public.runner_health_events (ecosystem, created_at DESC);

-- 3. Extend contact_messages for support triage (status, assignee, internal notes)
ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  ADD COLUMN IF NOT EXISTS assignee_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS internal_notes TEXT;

-- 4. Platform announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'warning', 'maintenance')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Email campaigns with opt-out respect (user_settings.email_notifications)
CREATE TABLE IF NOT EXISTS public.email_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'opted_in',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'queued', 'sent')),
  recipient_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Feature flags
CREATE TABLE IF NOT EXISTS public.feature_flags (
  key TEXT PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  rollout_pct INTEGER NOT NULL DEFAULT 100 CHECK (rollout_pct BETWEEN 0 AND 100),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Background data export jobs (single-user expiring download links)
CREATE TABLE IF NOT EXISTS public.data_export_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  dataset TEXT NOT NULL CHECK (dataset IN ('users', 'submissions', 'competitions', 'certificates', 'feedback', 'audit_logs')),
  format TEXT NOT NULL CHECK (format IN ('csv', 'xlsx', 'json')),
  includes_pii BOOLEAN NOT NULL DEFAULT FALSE,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  columns JSONB NOT NULL DEFAULT '[]'::jsonb,
  reason TEXT NOT NULL CHECK (length(trim(reason)) >= 3),
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('queued', 'processing', 'ready', 'failed', 'expired')),
  row_count INTEGER NOT NULL DEFAULT 0,
  download_token_hash TEXT UNIQUE,
  content_text TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  downloaded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_data_export_jobs_requester
  ON public.data_export_jobs (requester_id, created_at DESC);

-- 8. Row-Level Security
ALTER TABLE public.content_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.runner_health_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_export_jobs ENABLE ROW LEVEL SECURITY;

-- Hidden payload is NEVER exposed to anon/authenticated clients via RLS; only service_role reads content_revisions
CREATE POLICY "content_revisions_admin_only" ON public.content_revisions
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'content_manager', 'challenge_manager']));

CREATE POLICY "runner_health_admin_read" ON public.runner_health_events
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'ecosystem_manager']));

CREATE POLICY "announcements_public_read" ON public.announcements
  FOR SELECT USING (active = TRUE OR public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'support']));

CREATE POLICY "email_campaigns_admin_only" ON public.email_campaigns
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'support']));

CREATE POLICY "feature_flags_admin_read" ON public.feature_flags
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));

CREATE POLICY "data_export_jobs_requester_only" ON public.data_export_jobs
  FOR SELECT USING (auth.uid() = requester_id);
