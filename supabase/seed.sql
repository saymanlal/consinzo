-- CONSINZO Seed Data (Roles, Categories, Initial Ecosystems, Achievements)

INSERT INTO public.roles (name, description) VALUES
  ('user', 'Standard authenticated user'),
  ('developer', 'Standard authenticated engineering user'),
  ('organizer', 'Can create and manage competitions'),
  ('competition_organizer', 'Can create and manage competitions'),
  ('support', 'Can triage inbox, assist users, and post announcements'),
  ('moderator', 'Can review reports, flags, and moderate user accounts'),
  ('security_reviewer', 'Can review audit reports and security mission findings'),
  ('content_manager', 'Can create, version, publish, and roll back challenges, missions, and courses'),
  ('content_editor', 'Can author and edit draft knowledge entries'),
  ('ecosystem_manager', 'Can manage ecosystem registry and toolchain metadata'),
  ('challenge_manager', 'Can review, validate, and publish challenges'),
  ('admin', 'Platform operations and user administrator'),
  ('platform_admin', 'Platform operations and moderation administrator'),
  ('super_admin', 'Full administrative control')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.challenge_categories (id, label, description) VALUES
  ('programming-fundamentals', 'Programming Fundamentals', 'Core syntax, types, memory, and deterministic execution'),
  ('smart-contract-engineering', 'Smart Contract Engineering', 'Stateful contracts, modifiers, events, and patterns'),
  ('protocol-implementation', 'Protocol Implementation', 'AMMs, vaults, governance, and core protocol mechanics'),
  ('defi-engineering', 'DeFi Engineering', 'Lending, pricing curves, collateralization, and accounting'),
  ('token-standards', 'Token Standards', 'ERC-20, ERC-721, ERC-1155, ERC-4626 and cross-ecosystem standards'),
  ('blockchain-infrastructure', 'Blockchain Infrastructure', 'Indexing, signatures, Merkle proofs, and verification'),
  ('advanced-blockchain-systems', 'Advanced Blockchain Systems', 'Account abstraction, intents, and gas optimization'),
  ('security-engineering', 'Security Engineering', 'Exploit reproduction, patching, and invariant defense'),
  ('cross-chain-development', 'Cross-Chain Development', 'Messaging verification, replay protection, and bridges'),
  ('ecosystem-integrations', 'Ecosystem Integrations', 'SDKs, RPCs, and native toolchain integrations')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.ecosystems (id, name, short_name, adapter_id, support_level, architecture_notes, official_docs_url) VALUES
  ('ethereum-evm', 'Ethereum / EVM', 'EVM', 'evm-foundry-solc', 4, 'Primary Phase 1 ecosystem with real solc compilation and EVM test execution.', 'https://docs.soliditylang.org/'),
  ('solana', 'Solana', 'SOL', 'solana-anchor-adapter', 1, 'Account-based Sealevel runtime. Editor syntax support only in Phase 1.', 'https://solana.com/docs'),
  ('sui', 'Sui', 'SUI', 'sui-move-adapter', 0, 'Object-centric Move model (distinct from Aptos). Reference only in Phase 1.', 'https://docs.sui.io/'),
  ('aptos', 'Aptos', 'APT', 'aptos-move-adapter', 0, 'Account-resource Move model (distinct from Sui). Reference only in Phase 1.', 'https://aptos.dev/'),
  ('starknet', 'Starknet', 'STRK', 'starknet-cairo-adapter', 0, 'Validity-rollup Cairo VM ecosystem. Reference only in Phase 1.', 'https://docs.starknet.io/'),
  ('cardano', 'Cardano', 'ADA', 'cardano-aiken-adapter', 0, 'Extended UTXO validator model. Reference only.', 'https://aiken-lang.org/'),
  ('near', 'NEAR', 'NEAR', 'near-ts-vm-adapter', 3, 'Sharded WebAssembly async-call model. TypeScript near-sdk-js execution via deterministic Node VM runner.', 'https://docs.near.org/'),
  ('cosmos', 'Cosmos', 'ATOM', 'cosmos-cosmwasm-adapter', 1, 'Actor-model CosmWasm over IBC (distinct from NEAR). Editor syntax only.', 'https://docs.cosmwasm.com/'),
  ('algorand', 'Algorand', 'ALGO', 'algorand-algokit-adapter', 0, 'AVM stateful & stateless smart contracts. Reference only.', 'https://developer.algorand.org/'),
  ('tezos', 'Tezos', 'XTZ', 'tezos-ligo-adapter', 0, 'Michelson stack VM. Reference only.', 'https://tezos.com/developers/')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.achievements (id, title, description, criteria_type) VALUES
  ('first-verified-pass', 'First Verified Pass', 'Passed all public and hidden evaluation tests on an engineering challenge.', 'server_verified_submission'),
  ('evm-token-architect', 'Token Standard Architect', 'Completed ERC-20 and ERC-721 engineering challenges with verified tests.', 'server_verified_category'),
  ('security-defender', 'Invariant Defender', 'Identified and patched a critical smart contract vulnerability.', 'server_verified_security'),
  ('defi-protocol-builder', 'DeFi Protocol Architect', 'Completed Constant Product AMM and ERC-4626 Yield Vault challenges.', 'server_verified_defi'),
  ('security-arena-specialist', 'Security Arena Specialist', 'Completed 5 or more validated Security Arena missions.', 'server_verified_security_count'),
  ('contest-competitor', 'Contest Competitor', 'Registered and scored in a timed CONSINZO engineering competition.', 'server_verified_contest'),
  ('near-ts-architect', 'NEAR TypeScript Engineer', 'Completed NEAR Counter and NEAR Weighted DAO Voting challenges.', 'server_verified_ecosystem'),
  ('zero-hint-purist', 'One-Shot Purist', 'Scored 95 or higher on the very first evaluated submission of a challenge.', 'server_verified_first_try'),
  ('cross-chain-polyglot', 'Cross-Chain Polyglot', 'Shipped verified smart contracts on both Ethereum EVM (Solidity) and NEAR (TypeScript).', 'server_verified_multi_ecosystem'),
  ('streak-spark-3', '3-Day Build Streak', 'Maintained verified passing smart-contract commits across 3 consecutive UTC days.', 'server_verified_streak_3'),
  ('streak-iron-7', '7-Day Iron Streak', 'Sustained a full 7-day unbroken streak of verified engineering passes.', 'server_verified_streak_7'),
  ('streak-inferno-30', '30-Day Chain Inferno', 'Unstoppable 30-day streak shipping server-verified smart contracts every single day.', 'server_verified_streak_30'),
  ('legend-grand-auditor', 'Grand Protocol Auditor', 'Elite legend tier awarded for clearing 10+ Security Arena exploit and defense missions.', 'server_verified_legend_security'),
  ('legend-10k-titan', '10K Verified Titan', 'Crossed 10,000 server-verified engineering points across hidden test evaluations.', 'server_verified_legend_points'),
  ('legend-consummate-architect', 'Consummate Sovereign', 'Hall-of-Fame Legend crest for passing 20+ verified challenges across protocols & security.', 'server_verified_legend_mastery'),
  ('token-minter', 'ERC-20 Craftsperson', 'Built a deterministic fungible token vault passing allowance and supply tests.', 'server_verified_erc20'),
  ('security-spotter', 'Exploit Spotter', 'Defended a vulnerable smart contract against a live exploit vector.', 'server_verified_security_entry'),
  ('protocol-apprentice', 'Protocol Apprentice', 'Completed a core DeFi or DAO governance smart contract challenge.', 'server_verified_defi_entry'),
  ('early-explorer', 'Category Explorer', 'Verified solutions across 3 or more distinct engineering categories.', 'server_verified_categories_3'),
  ('near-starter', 'NEAR Chain Builder', 'Compiled and passed your first NEAR TypeScript smart contract suite.', 'server_verified_near_entry'),
  ('social-connector', 'Verified Networker', 'Connected developer identity (GitHub or Wallet) and active profile bio.', 'server_verified_identity'),
  ('community-favorite', 'Community Respect', 'Earned 5+ reactions or followers from builders exploring your profile.', 'server_verified_community')
ON CONFLICT (id) DO NOTHING;
