# Stop the Re-Initialize Admin Takeover

This is a security mission. The contract works, and it even protects its settings with signatures. It still lost its admin to a stranger. Your job is to find out how and close the hole.

## The story

A team deployed a small treasury contract on Stellar. Right after deployment they called `initialize` to make their own account the admin and to set a 1% fee. Two weeks later the fee was suddenly 10% and the team could no longer change it. The admin address stored in the contract was one they had never seen.

Nobody stole the team's keys. The attacker only used the contract's public functions.

## What you need to know

- **Soroban**: the smart contract system of the Stellar blockchain. Contracts are written in Rust.
- **Address**: the identifier of an account or a contract.
- **Admin**: the one address that is allowed to change the contract's settings.
- **Initialize**: a setup function that is meant to run once, right after the contract is created.
- **Instance storage**: the storage area for small values that belong to the whole contract, such as the admin.
- **`has`**: a storage call that answers yes or no: is there a value under this key?
- **`require_auth()`**: a check that says "this address must have signed this call".
- **Panic**: stopping the call with an error. Everything the call did is undone.
- **Basis points (bps)**: hundredths of a percent. 100 bps is 1%, 1000 bps is 10%.

## The contract

| Function | What it does |
| --- | --- |
| `initialize(admin, fee_bps)` | Stores the first admin and the starting fee. |
| `set_admin(new_admin)` | Hands the admin role over. The current admin must sign. |
| `set_fee_bps(fee_bps)` | Changes the fee. The current admin must sign. |
| `admin()` | Returns the current admin. |
| `fee_bps()` | Returns the current fee. |

## The attack

```text
initialize(admin = TEAM, fee_bps = 100)       -> ok
admin()                                       -> TEAM

initialize(admin = MALLORY, fee_bps = 1000)   sent by MALLORY -> ok (this is the bug)
admin()                                       -> MALLORY
set_fee_bps(250)   signed by TEAM             -> fails, TEAM is no longer the admin
```

## Your task

1. Open `src/lib.rs` and compare `initialize` with `set_admin` and `set_fee_bps`.
2. Make `initialize` check whether an admin is already stored under `DataKey::Admin`.
3. If one is stored, panic with the message `already initialized`.
4. Put this check at the top of `initialize`, before anything is written to storage.
5. Leave the rest of the contract as it is.

After your fix:

```text
initialize(admin = TEAM, fee_bps = 100)       -> ok
initialize(admin = MALLORY, fee_bps = 1000)   -> panics with "already initialized"
admin()                                       -> TEAM
set_admin(NEW_TEAM)   signed by TEAM          -> ok, a proper handover still works
```

## Rules

- The panic message for a repeated call is exactly `already initialized`.
- The check must come before every `set` in `initialize`.
- Panic when an admin **is** stored, not when it is missing.
- Do not remove `set_admin`. A signed handover is fine. An unsigned overwrite is the bug.
- Never remove the admin key from storage.
- Do not change function names, parameters or `MAX_FEE_BPS`.

## How to work on it

1. Run the public checks. At the start two of them fail and tell you what is missing.
2. Edit `src/lib.rs` only. `test/TreasuryTest.ts` is read-only and shows the public checks.
3. Submit when the public checks pass. A stricter hidden suite checks the position and direction of your guard and makes sure the rest of the contract is still protected.

## For coders

```rust
pub fn initialize(env: Env, admin: Address, fee_bps: u32)
pub fn set_admin(env: Env, new_admin: Address)
```

- Check with `env.storage().instance().has(&DataKey::Admin)`.
- Both `if ... { panic!("already initialized") }` and `assert!(!..., "already initialized")` are accepted.
- Guard on the admin key. It is the value an attacker wants to overwrite, and it is never cleared.
- Grading inspects your source text. Comments are ignored, so the fix must be real code.
