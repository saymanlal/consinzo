# How the reference solution works

1. **The issuer is fixed at deployment.** The constructor stores `msg.sender` in `issuer`. That address is the only one that can create points.

2. **`award` creates points.**
   - `if (msg.sender != issuer) revert NotIssuer();` stops anyone else from minting. Without it, any user could give themselves unlimited points and the programme would be worthless.
   - `if (to == address(0)) revert ZeroAddress();` stops points being created where nobody can ever use them, which would inflate `totalPoints` with dead points.
   - It then adds `amount` to both `balanceOf[to]` and `totalPoints`. These two updates always happen together, which is what keeps the invariant "sum of balances == totalPoints" true.

3. **`transfer` moves points that already exist.**
   - The zero-address check comes first, for the same reason as above: points sent there are gone for good.
   - It reads the caller's balance once and reverts with `InsufficientPoints()` if it is too small. Solidity 0.8 would also revert on underflow, but a named error tells the user exactly what went wrong.
   - The debit is written to storage first, then the credit is added to storage. Because both are separate storage updates, a transfer to yourself subtracts and then adds back the same amount, so the balance is unchanged. A common bug is to compute both new balances from values read before either write, which turns a self-transfer into free points.
   - `totalPoints` is not touched: points only change hands.

4. **`unchecked` for the debit** saves a little gas, and is safe only because the balance was compared with `amount` on the line before.

5. **Reverts undo everything**, so a failed transfer or award leaves every balance and the total exactly as they were.
