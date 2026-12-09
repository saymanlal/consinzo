# One-Vote-Per-Address Poll with a Deadline

A poll is a simple question with a fixed list of answers. In this challenge you write a small program that lives on the Stellar network and runs a fair poll. Every account gets exactly one vote. Voting stops at a set moment. After that moment anyone can ask which answer won.

## What you will build

A Soroban contract with four functions:

- `create` opens the poll and sets how many options it has and when it closes.
- `vote` records one vote for one option.
- `tally` tells you how many votes an option has.
- `winner` tells you which option won, but only after the poll has closed.

## What you need to know

- **Smart contract**: a program stored on a blockchain. Anyone can call its public functions.
- **Soroban**: the smart contract platform of the Stellar network. Contracts are written in Rust.
- **Address**: the identifier of an account or contract, similar to a username that nobody can fake.
- **`require_auth`**: a call that stops the function unless the owner of that address signed the request.
- **Ledger**: Stellar groups transactions into numbered batches called ledgers. A new one closes roughly every five seconds.
- **Ledger sequence**: the number of the current ledger. It only goes up, so it works as a clock.
- **Storage**: the place where a contract keeps data between calls. *Instance* storage holds small settings. *Persistent* storage holds one entry per key, such as one entry per voter.
- **TTL (time to live)**: how long a storage entry is kept before it is archived. Contracts extend it when they write.
- **Contract error**: a numbered failure code the contract returns instead of crashing.

## Your task

Open `src/lib.rs`. The error codes, the storage keys and the function signatures are already there. Replace every `todo!()`.

1. In `create`, require the admin's signature. Fail with `AlreadyInitialized` if the poll already exists, with `NoOptions` if `options` is 0, and with `InvalidDeadline` if `end_ledger` is not in the future. Then save the admin, the option count and the end ledger in instance storage.
2. In `vote`, require the voter's signature first.
3. Still in `vote`, fail with `PollClosed` when the current ledger sequence is equal to or greater than the end ledger.
4. Fail with `InvalidOption` when `option` is not smaller than the option count.
5. Fail with `AlreadyVoted` when `DataKey::Voted(voter)` is already stored. Otherwise store it.
6. Add one to `DataKey::Tally(option)`.
7. In `tally`, return the stored count for the option, or 0 if nobody voted for it.
8. In `winner`, fail with `PollStillOpen` before the end ledger. Afterwards return the option with the most votes. On a tie the lowest option number wins.

## Example

A poll is created with 3 options and `end_ledger = 1000`. The current ledger is 900.

| Ledger | Call | Result |
| --- | --- | --- |
| 900 | Alice votes for option 1 | accepted |
| 901 | Alice votes for option 2 | fails with `AlreadyVoted` |
| 902 | Bob votes for option 5 | fails with `InvalidOption` |
| 903 | Bob votes for option 2 | accepted |
| 950 | anyone calls `winner` | fails with `PollStillOpen` |
| 1000 | Carol votes for option 0 | fails with `PollClosed` |
| 1000 | anyone calls `winner` | returns `1` (options 1 and 2 are tied with one vote, the lower number wins) |

## Rules

- Edit only `src/lib.rs`.
- Keep the function names, parameters and error names as they are.
- Use the ledger sequence for the deadline, not the timestamp.
- Do not leave `todo!()` or `unimplemented!()` in the file.
- The tests read your source code, so answers written inside comments do not count.

## For coders

```rust
pub fn create(env: Env, admin: Address, options: u32, end_ledger: u32) -> Result<(), Error>
pub fn vote(env: Env, voter: Address, option: u32) -> Result<(), Error>
pub fn tally(env: Env, option: u32) -> u32
pub fn winner(env: Env) -> Result<u32, Error>
```

- Storage layout: `DataKey::Admin`, `DataKey::Options` and `DataKey::EndLedger` in instance storage; `DataKey::Tally(u32)` and `DataKey::Voted(Address)` in persistent storage.
- Load the deadline into a variable named `end_ledger` and compare it with `env.ledger().sequence()`. Voting is closed when `sequence >= end_ledger`. `winner` is available under exactly the same condition.
- Valid options are `0..options`, so `option >= options` is invalid.
- The duplicate check must come before any write. The `Voted` flag is written before the tally changes.
- In `winner`, iterate upwards and use a strict `>` comparison so the first option to reach the highest count is kept.
- Extend the TTL of the persistent entries you write with `env.storage().persistent().extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND_TO)`.
