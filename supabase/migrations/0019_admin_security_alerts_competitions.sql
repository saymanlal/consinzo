-- Phase 3: Security Dashboard, Alert Rules, Competitions/Organisations & Certificates

CREATE TABLE IF NOT EXISTS public.security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'login_success',
      'login_failure',
      'signup',
      'rate_limit_hit',
      'http_401',
      'http_403',
      'http_429',
      'http_5xx',
      'blocked_request',
      'sandbox_violation',
      'suspicious_submission'
    )
  ),
  ip_address TEXT NOT NULL DEFAULT '',
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  path TEXT NOT NULL DEFAULT '',
  status_code INTEGER,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_events_created ON public.security_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_events_type_ip ON public.security_events(event_type, ip_address);

CREATE TABLE IF NOT EXISTS public.blocked_ips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_cidr TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.security_alert_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (
    event_type IN ('brute_force', 'role_change', 'bulk_export', 'sandbox_escape', 'error_spike')
  ),
  threshold INTEGER NOT NULL DEFAULT 5,
  window_minutes INTEGER NOT NULL DEFAULT 15,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'webhook')),
  target TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.security_alert_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id UUID REFERENCES public.security_alert_rules(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'high',
  summary TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  contact_email TEXT NOT NULL DEFAULT '',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.issued_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  course_or_contest_slug TEXT NOT NULL DEFAULT '',
  issued_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  revoke_reason TEXT
);

ALTER TABLE public.contests
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS leaderboard_frozen BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS ended_early_at TIMESTAMPTZ;

ALTER TABLE public.contest_plagiarism_flags
  ADD COLUMN IF NOT EXISTS appeal_status TEXT NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS appeal_notes TEXT,
  ADD COLUMN IF NOT EXISTS reviewer_notes TEXT;

ALTER TABLE public.security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_ips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alert_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alert_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issued_certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Security read for moderators and admins" ON public.security_events;
CREATE POLICY "Security read for moderators and admins" ON public.security_events
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'moderator', 'security_reviewer']));

DROP POLICY IF EXISTS "Blocked IPs super_admin manage" ON public.blocked_ips;
CREATE POLICY "Blocked IPs super_admin manage" ON public.blocked_ips
  FOR ALL USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));

DROP POLICY IF EXISTS "Alert rules super_admin manage" ON public.security_alert_rules;
CREATE POLICY "Alert rules super_admin manage" ON public.security_alert_rules
  FOR ALL USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));

DROP POLICY IF EXISTS "Alert events read" ON public.security_alert_events;
CREATE POLICY "Alert events read" ON public.security_alert_events
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'moderator', 'security_reviewer']));

DROP POLICY IF EXISTS "Organisations admin manage" ON public.organisations;
CREATE POLICY "Organisations admin manage" ON public.organisations
  FOR ALL USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'organizer', 'competition_organizer']));

DROP POLICY IF EXISTS "Issued certificates read own or admin" ON public.issued_certificates;
CREATE POLICY "Issued certificates read own or admin" ON public.issued_certificates
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'organizer', 'competition_organizer'])
  );

DROP POLICY IF EXISTS "Issued certificates admin write" ON public.issued_certificates;
CREATE POLICY "Issued certificates admin write" ON public.issued_certificates
  FOR ALL USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin', 'organizer', 'competition_organizer']));
