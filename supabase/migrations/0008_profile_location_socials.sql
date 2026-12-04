-- Migration 0008: Add location (city, country) and social profile links (X, LinkedIn) to profiles

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS x_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS linkedin_url TEXT NOT NULL DEFAULT '';
