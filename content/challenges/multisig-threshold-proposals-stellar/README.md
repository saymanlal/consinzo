# Build a Threshold Multisig with Proposals

A normal account is controlled by one key. If that key is lost or stolen, everything is gone. A **multisig** (multi-signature) contract spreads the control over several people: money only moves when enough of them agree. In this challenge you build the core of such a contract.

## What you will build

A treasury that holds one token and is controlled by a list of signers. It works in three steps:

1. A signer **proposes** a payment: "send 100 tokens to Carol".
2. Signers **approve** the proposal, one call each.
3. Once enough signers approved, anyone can **execute** the proposal and the tokens are sent.

"Enough" is a number called the **threshold**. With 3 signers and a threshold of 2 you have a "2-of-3" multisig.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract.
- **Signer**: an address on the contract's list of people who may propose and approve.
- **Threshold**: how many different signers must approve before a proposal can be executed.
- **Proposal**: a stored record of one requested payment: who gets paid, how much, who approved, and whether it was already executed.
- **`require_auth()`**: a check that says "this address must have signed this call".
- **`Vec`**: Soroban's list type. `contains` asks whether a value is in the list, `push_back` adds one at the end, `len` returns the length.
- **Panic**: stopping the call with an error. Everything the call did is undone.

## What is already written

Open `src/lib.rs`. You get the storage keys, the `Proposal` struct, `initialize`, the two view functions and these helpers:

| Helper | What it does |
| --- | --- |
| `require_signer(&env, &who)` | Panics with `not a signer` unless `who` is on the signer list. |
| `read_threshold(&env)` | Returns the threshold. |
| `read_proposal(&env, id)` | Loads a proposal. Panics with `proposal not found` for an unknown id. |
| `write_proposal(&env, id, &proposal)` | Saves a proposal. |
| `token_client(&env)` | Returns a client for the treasury's token. |

## Your task

Complete the three functions marked `TODO`.

**`propose(env, proposer, to, amount) -> u32`**

1. Call `proposer.require_auth()`.
2. Call `require_signer(&env, &proposer)`.
3. Panic with `amount must be positive` when `amount <= 0`.
4. Read the next id from instance storage under `DataKey::NextId`. Use `0` when nothing is stored.
5. Build a `Proposal` with `approvals: Vec::new(&env)` and `executed: false`, and save it under that id.
6. Store `id + 1` under `DataKey::NextId` and return the id.

**`approve(env, signer, proposal_id)`**

1. Call `signer.require_auth()`, then `require_signer(&env, &signer)`.
2. Load the proposal.
3. Panic with `already executed` when `proposal.executed` is true.
4. Panic with `already approved` when `proposal.approvals` already contains `signer`.
5. Add `signer` to `proposal.approvals` and save the proposal.

**`execute(env, proposal_id)`**

1. Load the proposal.
2. Panic with `already executed` when `proposal.executed` is true.
3. Panic with `not enough approvals` when `proposal.approvals.len()` is below the threshold.
4. Set `proposal.executed = true` and save the proposal.
5. Send `proposal.amount` tokens from this contract to `proposal.to`.

Remove every `todo!()` and the `let _ = ...;` lines above them.

## Example

A 2-of-3 multisig with signers ALICE, BOB and CAROL:

```text
propose(ALICE, to = DAVE, amount = 100)   signed by ALICE -> 0
propose(MALLORY, to = MALLORY, 999)       signed by MALLORY -> panics "not a signer"

approve(ALICE, 0)   signed by ALICE       -> ok, 1 approval
approve(ALICE, 0)   signed by ALICE       -> panics "already approved"
execute(0)                                -> panics "not enough approvals"

approve(BOB, 0)     signed by BOB         -> ok, 2 approvals
execute(0)                                -> ok, DAVE receives 100 tokens
execute(0)                                -> panics "already executed"
approve(CAROL, 0)   signed by CAROL       -> panics "already executed"
```

## Rules

- Use the exact panic messages shown above.
- Every check comes before the first storage write of the function.
- The proposer does not approve automatically. A new proposal has zero approvals.
- Exactly `threshold` approvals are enough. Do not ask for one more.
- In `execute`, mark the proposal executed and save it **before** the token transfer.
- `execute` needs no signature. The approvals are the permission.
- Do not change `initialize`, the helpers, the types or any function signature.

## How to work on it

1. Run the public checks first. They all fail on the untouched starter and each message names the next thing to add.
2. Work function by function: `propose`, then `approve`, then `execute`. Run the checks after each one.
3. Edit `src/lib.rs` only. `test/MultisigTest.ts` is read-only and shows the public checks.
4. Submit when the public checks pass. A stricter hidden suite checks the order of your checks, the exact threshold comparison and that a proposal can never be paid twice.

## For coders

```rust
pub fn propose(env: Env, proposer: Address, to: Address, amount: i128) -> u32
pub fn approve(env: Env, signer: Address, proposal_id: u32)
pub fn execute(env: Env, proposal_id: u32)
```

- `Vec::len()` returns `u32`, the same type as the threshold.
- Write the guards as plain `if condition { panic!("message"); }` blocks and use the provided helpers and the variable name `proposal`. The grader reads your source text and looks for these shapes.
- `require_auth()` alone is not access control. It proves that an address signed. `require_signer` decides whether that address is allowed.
- Comments are ignored by the grader, so the logic must be real code.
