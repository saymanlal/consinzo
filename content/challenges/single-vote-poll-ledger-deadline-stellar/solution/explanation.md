# Solution walkthrough

## Storage layout
The poll settings (`Admin`, `Options`, `EndLedger`) are small and always needed together, so they live in instance storage. Each voter flag and each option count is its own persistent entry (`Voted(Address)`, `Tally(u32)`). That keeps the cost of one vote constant no matter how many people have voted.

## `create`
1. `admin.require_auth()` proves the caller owns the admin address.
2. `has(&DataKey::Admin)` stops a second `create` from wiping a running poll (`AlreadyInitialized`).
3. `options == 0` is rejected because a poll without answers can never have a winner (`NoOptions`).
4. `end_ledger <= sequence` is rejected because the poll would already be closed (`InvalidDeadline`).
5. Only then are the three settings written.

## `vote`
The order of the checks matters.

1. `voter.require_auth()` comes first. Without it anyone could vote in someone else's name, and the one-vote rule would mean nothing.
2. `sequence >= end_ledger` returns `PollClosed`. The comparison is `>=`, not `>`. `end_ledger` is the first ledger where voting is closed, and `winner` uses the mirror condition `sequence < end_ledger`. With `>` there would be one ledger where a vote and `winner` are both allowed, so the result could change after it was read.
3. `option >= options` returns `InvalidOption`. Valid indexes are `0..options`. Without this check votes could be stored under tallies that `winner` never looks at.
4. `has(&Voted(voter))` returns `AlreadyVoted`. This check is done before any write.
5. The `Voted` flag is stored, then the tally is read with `unwrap_or(0)`, increased by one and written back.
6. The TTL of both entries is extended so an archived flag cannot let somebody vote twice during a long poll.

## `tally`
A read with `unwrap_or(0)`. An option nobody voted for has no entry, and that simply means zero.

## `winner`
1. `sequence < end_ledger` returns `PollStillOpen`. Reporting a winner early would be misleading, because later votes can still change it.
2. The loop walks options from 0 upwards and remembers the best count. It replaces the best only when `count > best_count`. Because the comparison is strict, a later option with the same count does not replace an earlier one, so the lowest index wins a tie. With no votes at all the answer is option 0.

## Why errors instead of panics
Every failure returns a named `Error` variant. Callers and tests can tell the cases apart, and Soroban rolls back all storage changes of a call that returns `Err`.
