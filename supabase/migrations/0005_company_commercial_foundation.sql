-- Migration 0005: Company, Commercial, Enterprise, Institutional, Funding & Partnership Foundation
-- Backward-compatible additive migration with strict RLS policies.

-- 1. Organizations (Enterprise, Universities, Audit Firms, Ecosystem Foundations)
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('enterprise', 'university', 'audit_firm', 'ecosystem', 'agency')),
  website TEXT,
  country TEXT,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('org_admin', 'reviewer', 'faculty', 'member', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, user_id)
);

-- 2. Configurable Subscription Plans & Entitlements (No hardcoded pricing)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('community', 'professional', 'teams', 'enterprise', 'institutional')),
  tagline TEXT NOT NULL,
  monthly_price_usd INTEGER,
  annual_price_usd INTEGER,
  billing_mode TEXT NOT NULL DEFAULT 'self_serve' CHECK (billing_mode IN ('free', 'self_serve', 'custom_contract')),
  entitlements JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.organization_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'trialing' CHECK (status IN ('trialing', 'active', 'past_due', 'cancelled')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  renews_at TIMESTAMPTZ
);

-- 3. Commercial, Enterprise, Institutional & Partnership Inquiries
CREATE TABLE IF NOT EXISTS public.commercial_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL CHECK (inquiry_type IN ('enterprise', 'institutional', 'ecosystem_partnership', 'talent', 'demo', 'research')),
  organization_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role_title TEXT,
  ecosystem_focus TEXT,
  team_size TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'qualified', 'contacted', 'proposal', 'won', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Funding Intelligence Database (Grants, Accelerators, VC)
CREATE TABLE IF NOT EXISTS public.funding_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  organization TEXT NOT NULL,
  official_url TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('public_grant', 'ecosystem_grant', 'accelerator', 'vc', 'research_grant')),
  amount_range TEXT,
  currency TEXT DEFAULT 'USD',
  geographic_eligibility TEXT NOT NULL,
  entity_requirements TEXT NOT NULL,
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'under_research' CHECK (
    status IN ('discovered', 'under_research', 'eligible', 'eligibility_unclear', 'ineligible', 'preparing_application', 'submitted', 'interview', 'accepted', 'rejected', 'closed')
  ),
  dilution_status TEXT NOT NULL DEFAULT 'non_dilutive' CHECK (dilution_status IN ('non_dilutive', 'equity', 'hybrid', 'unknown')),
  notes TEXT,
  last_verified_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Ecosystem Partnerships CRM
CREATE TABLE IF NOT EXISTS public.ecosystem_partnerships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ecosystem_id TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  contact_name TEXT,
  contact_channel TEXT,
  proposal_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'prospect' CHECK (status IN ('prospect', 'outreach', 'proposal', 'active', 'renewal', 'paused')),
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  renewal_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. B2B Sales Prospects CRM
CREATE TABLE IF NOT EXISTS public.sales_prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('protocol', 'startup', 'audit_firm', 'infrastructure', 'agency', 'university', 'fintech')),
  ecosystem TEXT,
  decision_maker TEXT,
  contact_channel TEXT,
  stage TEXT NOT NULL DEFAULT 'discovered' CHECK (
    stage IN ('discovered', 'qualified', 'contact_identified', 'outreach_sent', 'response_received', 'discovery_meeting', 'proposal_submitted', 'negotiation', 'contract_signed', 'delivery', 'renewal')
  ),
  estimated_value_usd INTEGER,
  follow_up_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.commercial_inquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_funding_status ON public.funding_opportunities(status);
CREATE INDEX IF NOT EXISTS idx_prospects_stage ON public.sales_prospects(stage);

-- Enable RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funding_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecosystem_partnerships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_prospects ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public can read active subscription plans"
  ON public.subscription_plans FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "Admins manage subscription plans"
  ON public.subscription_plans FOR ALL
  USING (public.has_role(ARRAY['platform_admin', 'super_admin']));

CREATE POLICY "Members can view their organizations"
  ON public.organizations FOR SELECT
  USING (
    owner_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = id AND om.user_id = auth.uid()
    )
    OR public.has_role(ARRAY['platform_admin', 'super_admin'])
  );

CREATE POLICY "Authenticated users can create organizations"
  ON public.organizations FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Org members can read membership"
  ON public.organization_members FOR SELECT
  USING (user_id = auth.uid() OR public.has_role(ARRAY['platform_admin', 'super_admin']));

CREATE POLICY "Org members can read subscriptions"
  ON public.organization_subscriptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.organization_members om
      WHERE om.organization_id = organization_id AND om.user_id = auth.uid()
    )
    OR public.has_role(ARRAY['platform_admin', 'super_admin'])
  );

CREATE POLICY "Anyone can submit commercial inquiries"
  ON public.commercial_inquiries FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Admins can read and manage commercial inquiries"
  ON public.commercial_inquiries FOR ALL
  USING (public.has_role(ARRAY['platform_admin', 'super_admin']));

CREATE POLICY "Admins manage funding opportunities"
  ON public.funding_opportunities FOR ALL
  USING (public.has_role(ARRAY['platform_admin', 'super_admin']));

CREATE POLICY "Admins manage ecosystem partnerships"
  ON public.ecosystem_partnerships FOR ALL
  USING (public.has_role(ARRAY['platform_admin', 'super_admin']));

CREATE POLICY "Admins manage sales prospects"
  ON public.sales_prospects FOR ALL
  USING (public.has_role(ARRAY['platform_admin', 'super_admin']));

-- Seed default configurable subscription plans
INSERT INTO public.subscription_plans (slug, name, tier, tagline, monthly_price_usd, annual_price_usd, billing_mode, entitlements, sort_order)
VALUES
  (
    'community',
    'Community',
    'community',
    'Free access to public blockchain engineering challenges, Academy tracks, and verified developer portfolios.',
    0,
    0,
    'free',
    '["Public SolveDeck challenges", "Academy learning paths & Knowledge Hub", "Public developer portfolio (/u/username)", "Community competitions"]'::jsonb,
    1
  ),
  (
    'professional',
    'Professional',
    'professional',
    'Extended workspace runs, advanced Security Arena & Protocol Lab tracks, and verified skill assessments.',
    29,
    290,
    'self_serve',
    '["Extended daily execution runs", "Advanced Security & Protocol Labs", "Verified skill assessments", "Downloadable completion certificates"]'::jsonb,
    2
  ),
  (
    'teams',
    'Teams',
    'teams',
    'Collaborative project workspaces, team assessments, and shared engineering analytics for Web3 teams.',
    99,
    990,
    'self_serve',
    '["Up to 10 team seats", "Shared CONSINZO Studio workspaces", "Team assessment benchmarks", "Priority execution queue"]'::jsonb,
    3
  ),
  (
    'enterprise',
    'Enterprise',
    'enterprise',
    'Private challenges, candidate technical assessments, organization workspaces, API access, and dedicated support.',
    NULL,
    NULL,
    'custom_contract',
    '["Private challenge & security lab authoring", "Candidate technical assessments", "Organization workspace & RBAC", "REST API access & audit logs", "Dedicated onboarding & SLA"]'::jsonb,
    4
  ),
  (
    'institutional',
    'Institutional',
    'institutional',
    'University & bootcamp cohort management, faculty dashboards, practical assignments, and placement readiness.',
    NULL,
    NULL,
    'custom_contract',
    '["Faculty & student cohort workspaces", "Automated assignment grading", "Department & placement analytics", "Inter-university competitions", "Ecosystem-aligned curriculum"]'::jsonb,
    5
  )
ON CONFLICT (slug) DO NOTHING;
