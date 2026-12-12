-- Migration 0017: Super Admin Phase 1 — RBAC, MFA, Short Admin Sessions, Impersonation, Audit Immutability, User Moderation & Analytics

-- 1. Expand roles to support canonical admin console roles alongside legacy roles
DO $$
DECLARE
  constraint_name TEXT;
BEGIN
  SELECT conname INTO constraint_name
  FROM pg_constraint
  WHERE conrelid = 'public.roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) LIKE '%super_admin%';
  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.roles DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE public.roles
  ADD CONSTRAINT roles_name_check CHECK (
    name IN (
      'user',
      'developer',
      'organizer',
      'competition_organizer',
      'support',
      'moderator',
      'security_reviewer',
      'content_manager',
      'content_editor',
      'ecosystem_manager',
      'challenge_manager',
      'admin',
      'platform_admin',
      'super_admin'
    )
  );

INSERT INTO public.roles (name, description) VALUES
  ('user', 'Standard authenticated user'),
  ('organizer', 'Can create and manage competitions'),
  ('support', 'Can triage inbox, assist users, and post announcements'),
  ('moderator', 'Can review reports, flags, and moderate user accounts'),
  ('content_manager', 'Can create, version, publish, and roll back challenges, missions, and courses'),
  ('admin', 'Platform operations and user administrator')
ON CONFLICT (name) DO NOTHING;

-- 2. Extend profiles for moderation, activity, and attribution tracking
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'banned', 'deleted')),
  ADD COLUMN IF NOT EXISTS suspended_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ban_reason TEXT,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_login_ip TEXT,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
  ADD COLUMN IF NOT EXISTS referrer TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (status);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_last_seen_at ON public.profiles (last_seen_at DESC);

-- 3. Mandatory MFA factors for admin roles
CREATE TABLE IF NOT EXISTS public.admin_mfa_factors (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  totp_secret_encrypted TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  recovery_codes_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Short-lived admin sessions + re-auth elevation window
CREATE TABLE IF NOT EXISTS public.admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  mfa_verified_at TIMESTAMPTZ,
  elevated_until TIMESTAMPTZ,
  ip_address TEXT NOT NULL DEFAULT 'unknown',
  user_agent TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_active
  ON public.admin_sessions (user_id, expires_at DESC)
  WHERE revoked_at IS NULL;

-- 5. Read-only, time-limited "View as user" impersonation log
CREATE TABLE IF NOT EXISTS public.admin_impersonation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Auditable point adjustments (reason required)
CREATE TABLE IF NOT EXISTS public.point_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES public.profiles(id),
  delta INTEGER NOT NULL CHECK (delta <> 0),
  reason TEXT NOT NULL CHECK (length(trim(reason)) >= 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_point_adjustments_user
  ON public.point_adjustments (user_id, created_at DESC);

-- 7. Append-only admin audit log extensions & immutability trigger
ALTER TABLE public.admin_audit_logs
  ADD COLUMN IF NOT EXISTS before_state JSONB,
  ADD COLUMN IF NOT EXISTS after_state JSONB,
  ADD COLUMN IF NOT EXISTS ip_address TEXT,
  ADD COLUMN IF NOT EXISTS user_agent TEXT,
  ADD COLUMN IF NOT EXISTS reason TEXT;

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action
  ON public.admin_audit_logs (action, created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_admin_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_logs is append-only: updates and deletes are forbidden';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admin_audit_logs_immutable ON public.admin_audit_logs;
CREATE TRIGGER trg_admin_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_admin_audit_log_mutation();

-- 8. Prevent removal of the last super_admin at DB level
CREATE OR REPLACE FUNCTION public.prevent_last_super_admin_removal()
RETURNS TRIGGER AS $$
DECLARE
  super_role_id UUID;
  remaining_count INTEGER;
BEGIN
  SELECT id INTO super_role_id FROM public.roles WHERE name = 'super_admin' LIMIT 1;
  IF OLD.role_id = super_role_id THEN
    SELECT COUNT(*) INTO remaining_count
    FROM public.user_roles
    WHERE role_id = super_role_id AND user_id <> OLD.user_id;
    IF remaining_count = 0 THEN
      RAISE EXCEPTION 'Cannot remove the last super_admin';
    END IF;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_last_super_admin_removal ON public.user_roles;
CREATE TRIGGER trg_prevent_last_super_admin_removal
  BEFORE DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_super_admin_removal();

-- 9. Analytics events for real funnel, retention, and traffic attribution
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL CHECK (
    event_name IN ('visit', 'guest_run', 'signup', 'first_submission', 'first_pass')
  ),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  session_id TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  referrer TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name_time
  ON public.analytics_events (event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_time
  ON public.analytics_events (user_id, created_at DESC);

-- 10. Row-Level Security on new tables
ALTER TABLE public.admin_mfa_factors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_impersonation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_mfa_self_only" ON public.admin_mfa_factors
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "admin_sessions_self_or_super" ON public.admin_sessions
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(ARRAY['super_admin']));

CREATE POLICY "admin_impersonation_admin_read" ON public.admin_impersonation_sessions
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));

CREATE POLICY "point_adjustments_self_or_admin" ON public.point_adjustments
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));

CREATE POLICY "analytics_events_admin_read" ON public.analytics_events
  FOR SELECT USING (public.has_role(ARRAY['super_admin', 'admin', 'platform_admin']));
