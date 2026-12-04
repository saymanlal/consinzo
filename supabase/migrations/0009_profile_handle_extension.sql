-- Migration 0009: Optional Web3 handle extension (.eth, .sol, .bnb, .arb, .poly, .mon, .rbh, etc.)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS handle_extension TEXT NOT NULL DEFAULT '';
