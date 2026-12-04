-- Migration 0007: Extended Rare, Streak, and Legend Achievement Definitions
-- Additive seed migration aligned with apps/web/src/lib/achievements.ts

INSERT INTO public.achievements (id, title, description, criteria_type) VALUES
  ('zero-hint-purist', 'One-Shot Purist', 'Scored 95 or higher on the very first evaluated submission of a challenge.', 'server_verified_first_try'),
  ('cross-chain-polyglot', 'Cross-Chain Polyglot', 'Shipped verified smart contracts on both Ethereum EVM (Solidity) and NEAR (TypeScript).', 'server_verified_multi_ecosystem'),
  ('streak-spark-3', '3-Day Build Streak', 'Maintained verified passing smart-contract commits across 3 consecutive UTC days.', 'server_verified_streak_3'),
  ('streak-iron-7', '7-Day Iron Streak', 'Sustained a full 7-day unbroken streak of verified engineering passes.', 'server_verified_streak_7'),
  ('streak-inferno-30', '30-Day Chain Inferno', 'Unstoppable 30-day streak shipping server-verified smart contracts every single day.', 'server_verified_streak_30'),
  ('legend-grand-auditor', 'Grand Protocol Auditor', 'Elite legend tier awarded for clearing 10+ Security Arena exploit and defense missions.', 'server_verified_legend_security'),
  ('legend-10k-titan', '10K Verified Titan', 'Crossed 10,000 server-verified engineering points across hidden test evaluations.', 'server_verified_legend_points'),
  ('legend-consummate-architect', 'Consummate Sovereign', 'Hall-of-Fame Legend crest for passing 20+ verified challenges across protocols & security.', 'server_verified_legend_mastery')
ON CONFLICT (id) DO NOTHING;
