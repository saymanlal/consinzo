# Solution Explanation: NEAR Multisig Wallet

1. **Membership as a map.** The constructor validates the list once and stores every member under its own key in a `LookupMap<boolean>`. `isMember` is then a single storage read, and duplicate detection falls out of the same map while it is being filled.
2. **One guard for the shared checks.** `confirm`, `revoke`, `execute` and `cancel` all start with the same sequence: member, known id, `PENDING`, and for some of them not expired. The reference puts this in one private `load(id, rejectExpired)` helper so the order cannot drift between methods.
3. **Confirmations are keyed by member.** The key `` `${id}:${account}` `` makes a second `confirm` from the same member detectable (`Already confirmed`) and makes `revoke` an exact inverse. The counter on the request is only changed together with that key.
4. **Expiry is derived.** `near.blockTimestamp() >= expiresAt` is evaluated on every call. Nothing has to be "swept": an expired request simply cannot be confirmed or executed any more, and any member may cancel it to tidy up.
5. **Execute closes first.** The status is set to `EXECUTED` and written back before the balance and payout change. A second `execute` then fails on `Request closed`.
6. **Threshold and funds are separate checks.** `Not enough confirmations` is reported before `Insufficient funds`, so members learn about missing approvals even when the wallet is empty, and a fully approved request can be executed later once the wallet is funded (if it has not expired).

## Pitfalls
- Counting confirmations with a plain counter and no per-member record, which lets one member reach the threshold alone.
- Forgetting the proposer's automatic confirmation, or letting the proposer confirm again.
- Storing an `EXPIRED` status that nobody ever writes; the comparison with the block timestamp is the source of truth.
- Using `>` instead of `>=` for expiry: at exactly `expiresAt` the request is already expired.
- Letting any member cancel a live request, which would allow one member to veto everything.
- Checking the request before the caller, which leaks `Unknown request` to outsiders instead of `Not a member`.
