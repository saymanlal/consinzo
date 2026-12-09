# Solution Explanation: Fake Token Deposits on NEAR

## The five flaws and their fixes

1. **Unauthenticated `ftOnTransfer` (fake deposit).** The method is public, so "the token contract called me" has to be proven. The fix is one line: `assert(near.predecessorAccountId() === this.tokenId, "Unknown token")`. Without it an attacker either calls the method directly or runs `ft_transfer_call` on a worthless token they deployed; both credit a balance that is later paid out in the real token.

2. **Signer used as depositor.** `near.signerAccountId()` is the origin of the whole transaction. If a pool or DAO contract sends its own tokens to the desk as part of a transaction that an attacker signed (for example by triggering a public "rebalance" or "claim" method), the starter credits the attacker with the pool's tokens. The token contract passes the true owner as `sender_id`, and after fix 1 that argument comes from a trusted caller, so it is the only correct account to credit.

3. **Credit and refund of the same tokens.** The NEP-141 token refunds whatever `ft_on_transfer` returns. The starter stored `balance + amount` and returned the part above the cap, so the excess was both credited and sent back. The fix computes `accepted = min(amount, DEPOSIT_CAP - balance)`, credits `accepted`, and returns `amount - accepted`.

4. **Unknown `msg` treated as a deposit.** `msg` selects the action. A receiver that does not recognise it must not guess; returning the full amount makes the token contract undo the transfer. Throwing would also cause a full refund, but returning keeps the behaviour explicit and testable.

5. **Withdrawal state changed only in the callback.** Between `requestWithdraw` and `onWithdrawResolved` other transactions execute. Because the starter left the balance untouched until the callback, the same balance could back any number of pending withdrawals. The fix follows the pattern from the NEAR security docs: change state before the cross-contract call, and roll back in the callback only on failure. The callback additionally
   - requires `near.predecessorAccountId() === near.currentAccountId()`, so nobody can forge an outcome, and
   - requires status `PENDING` and moves it to `DONE` or `FAILED` before touching balances, so an outcome cannot be replayed (a replayed failure would mint refunds, a replayed success in the starter debited the victim again).

## Accounting
`totalHeld` rises by the accepted part of a deposit and falls only when a withdrawal is `DONE`. A failed withdrawal moves the amount from "pending" back to the balance, which leaves `totalHeld` unchanged. This keeps `totalHeld == sum(balances) + sum(pending)` at every step.

## Pitfalls
- Checking `signerAccountId()` against the token: a signer is never a token contract in a real deposit.
- Fixing the predecessor check but still crediting the signer.
- Capping the stored balance but adding the full `amount` to `totalHeld`.
- Applying the cap to refunds, which would destroy user funds when a transfer fails.
- Refunding before the status is updated, or checking only "withdrawal exists" instead of `PENDING`.
