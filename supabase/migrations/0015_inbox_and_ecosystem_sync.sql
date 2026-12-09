-- 0015: make bug reports, contact messages and organizer access requests reach the admin
-- inbox, and let every ecosystem in the registry exist in the database.
--
-- Safe to run more than once. Run it in the Supabase SQL editor (or `supabase db push`).

-- ── 1. Ecosystems ──────────────────────────────────────────────────────────────────────
-- BNB, Base, Arbitrum and TRON all run on the same EVM adapter as Ethereum. The UNIQUE
-- constraint on adapter_id made it impossible to insert them, so the challenge rows for
-- those chains could never be created and every submission on them failed with
-- "Failed to resolve challenge record."
ALTER TABLE public.ecosystems DROP CONSTRAINT IF EXISTS ecosystems_adapter_id_key;
DROP INDEX IF EXISTS public.ecosystems_adapter_id_key;
CREATE INDEX IF NOT EXISTS idx_ecosystems_adapter_id ON public.ecosystems(adapter_id);

INSERT INTO public.ecosystems
  (id, name, short_name, adapter_id, support_level, architecture_notes, official_docs_url)
VALUES
  ('ethereum-evm', 'Ethereum / EVM', 'EVM', 'evm-foundry-solc', 4, 'Primary Phase 1 ecosystem. Compiles Solidity via official solc and executes Foundry-compatible Solidity test suites via EthereumJS EVM or native forge.', 'https://docs.soliditylang.org/'),
  ('bnb', 'BNB Smart Chain', 'BNB', 'evm-foundry-solc', 4, 'EVM-compatible L1 (BEP-20 / BSC). Compiles Solidity via solc and executes test suites on EthereumJS EVM.', 'https://docs.bnbchain.org/'),
  ('base', 'Base', 'BASE', 'evm-foundry-solc', 4, 'OP Stack Ethereum L2. Compiles Solidity via solc and executes test suites on EthereumJS EVM.', 'https://docs.base.org/'),
  ('arbitrum', 'Arbitrum', 'ARB', 'evm-foundry-solc', 4, 'Arbitrum Nitro optimistic rollup (EVM + Stylus). Compiles Solidity via solc and executes test suites on EthereumJS EVM.', 'https://docs.arbitrum.io/'),
  ('tron', 'TRON', 'TRX', 'evm-foundry-solc', 4, 'TVM (TRON Virtual Machine) Solidity-compatible chain (TRC-20 / TRC-721). Compiles Solidity via solc and executes test suites on EthereumJS EVM.', 'https://developers.tron.network/'),
  ('solana', 'Solana', 'SOL', 'solana-anchor-adapter', 3, 'Account-based Sealevel runtime in Rust/Anchor. Evaluated via deterministic Rust syntax & behavioral contract-logic runner.', 'https://solana.com/docs'),
  ('stellar', 'Stellar (Soroban)', 'XLM', 'stellar-soroban-adapter', 3, 'Soroban WebAssembly smart contracts in Rust (#[contract] / #[contractimpl]). Evaluated via deterministic Rust syntax & behavioral contract-logic runner.', 'https://developers.stellar.org/docs/build/smart-contracts'),
  ('sui', 'Sui', 'SUI', 'sui-move-adapter', 0, 'Object-centric Move model (distinct adapter from Aptos Move; never shared with Aptos execution).', 'https://docs.sui.io/'),
  ('aptos', 'Aptos', 'APT', 'aptos-move-adapter', 3, 'Account-resource Move model (distinct execution adapter from Sui Move). Evaluated via deterministic Move syntax & behavioral contract-logic runner.', 'https://aptos.dev/'),
  ('starknet', 'Starknet', 'STRK', 'starknet-cairo-adapter', 0, 'Validity-rollup Cairo VM ecosystem. Planned for Phase 4.', 'https://docs.starknet.io/'),
  ('cardano', 'Cardano', 'ADA', 'cardano-aiken-adapter', 0, 'Extended UTXO (eUTXO) validator model. Planned for Phase 4.', 'https://aiken-lang.org/'),
  ('near', 'NEAR', 'NEAR', 'near-ts-vm-adapter', 3, 'Sharded WebAssembly async-call model. TypeScript near-sdk-js contract execution via deterministic Node VM runner; Rust cargo-near deferred.', 'https://docs.near.org/'),
  ('cosmos', 'Cosmos', 'ATOM', 'cosmos-cosmwasm-adapter', 1, 'Actor-model CosmWasm contracts over IBC. Distinct adapter from NEAR.', 'https://docs.cosmwasm.com/'),
  ('algorand', 'Algorand', 'ALGO', 'algorand-algokit-adapter', 0, 'AVM stateful & stateless smart contracts. Planned for Phase 4.', 'https://developer.algorand.org/'),
  ('tezos', 'Tezos', 'XTZ', 'tezos-ligo-adapter', 0, 'Formal-verification-oriented Michelson stack VM. Planned for Phase 4.', 'https://tezos.com/developers/')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  adapter_id = EXCLUDED.adapter_id,
  support_level = EXCLUDED.support_level,
  architecture_notes = EXCLUDED.architecture_notes,
  official_docs_url = EXCLUDED.official_docs_url,
  updated_at = NOW();

-- ── 2. Inbox (contact_messages) ────────────────────────────────────────────────────────
-- Created here too in case 0003 was never applied: production returned 500 for every bug
-- report and contact message because inserts into this table failed.
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK (char_length(email) <= 160),
  topic TEXT NOT NULL,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 4000),
  handled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies on purpose: only the server (service role) reads and writes.

-- Topics now include bug reports, ideas, praise and organizer access requests.
ALTER TABLE public.contact_messages DROP CONSTRAINT IF EXISTS contact_messages_topic_check;
ALTER TABLE public.contact_messages ADD CONSTRAINT contact_messages_topic_check CHECK (
  topic IN (
    'general', 'support', 'partnership', 'security', 'press',
    'bug', 'idea', 'praise', 'organizer_access'
  )
);
-- One-letter usernames and "Visitor" must always fit.
ALTER TABLE public.contact_messages DROP CONSTRAINT IF EXISTS contact_messages_name_check;
ALTER TABLE public.contact_messages ADD CONSTRAINT contact_messages_name_check
  CHECK (char_length(name) BETWEEN 1 AND 80);

ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS user_id UUID
  REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS rating SMALLINT
  CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS page TEXT
  CHECK (page IS NULL OR char_length(page) <= 200);
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS handled_at TIMESTAMPTZ;
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS handled_by UUID
  REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_contact_messages_inbox
  ON public.contact_messages(handled, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_topic
  ON public.contact_messages(topic, created_at DESC);

GRANT ALL ON public.contact_messages TO service_role;

-- Ask PostgREST to pick up the new columns right away.
NOTIFY pgrst, 'reload schema';
