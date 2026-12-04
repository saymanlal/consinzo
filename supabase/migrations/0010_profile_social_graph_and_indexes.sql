-- Migration 0010: Follower/Following social graph, public profile emoji reactions,
-- billion-scale profile search trigram indexes, and additional core/community achievements

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS public.profile_follows (
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_follows_following
  ON public.profile_follows (following_id);

CREATE TABLE IF NOT EXISTS public.profile_reactions (
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reactor_key TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('heart', 'fire', 'rocket', 'shield', 'bolt')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (target_user_id, reactor_key, reaction)
);

CREATE INDEX IF NOT EXISTS idx_profile_reactions_target
  ON public.profile_reactions (target_user_id, reaction);

-- Sub-millisecond prefix & trigram indexes for username, display_name, and unique wallet lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username_trgm
  ON public.profiles USING gin (username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_display_name_trgm
  ON public.profiles USING gin (display_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_lower
  ON public.profiles (LOWER(wallet_address))
  WHERE wallet_address IS NOT NULL;

ALTER TABLE public.profile_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_reactions ENABLE ROW LEVEL SECURITY;

INSERT INTO public.achievements (id, title, description, criteria_type) VALUES
  ('token-minter', 'ERC-20 Craftsperson', 'Built a deterministic fungible token vault passing allowance and supply tests.', 'server_verified_erc20'),
  ('security-spotter', 'Exploit Spotter', 'Defended a vulnerable smart contract against a live exploit vector.', 'server_verified_security_entry'),
  ('protocol-apprentice', 'Protocol Apprentice', 'Completed a core DeFi or DAO governance smart contract challenge.', 'server_verified_defi_entry'),
  ('early-explorer', 'Category Explorer', 'Verified solutions across 3 or more distinct engineering categories.', 'server_verified_categories_3'),
  ('near-starter', 'NEAR Chain Builder', 'Compiled and passed your first NEAR TypeScript smart contract suite.', 'server_verified_near_entry'),
  ('social-connector', 'Verified Networker', 'Connected developer identity (GitHub or Wallet) and active profile bio.', 'server_verified_identity'),
  ('community-favorite', 'Community Respect', 'Earned 5+ reactions or followers from builders exploring your profile.', 'server_verified_community')
ON CONFLICT (id) DO NOTHING;
