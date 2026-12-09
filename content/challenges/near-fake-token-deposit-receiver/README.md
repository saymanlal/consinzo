# Patch a NEAR Token Receiver That Accepts Fake Deposits

Applications on NEAR that hold tokens for users (exchanges, lending pools, games) keep their own notebook of "who deposited how much". The tokens themselves live in a separate token contract, so the application only learns about a deposit when the token contract calls it and says "this account just sent you 100 tokens". If the application believes that message from anybody, an attacker can simply say it without sending anything, and then withdraw real tokens that belong to other users. This is called a fake deposit, and it has drained real projects. In this mission you are handed a deposit desk with this hole and several related ones, and you fix it.

## What you will build

You patch `TokenDesk` in `src/TokenDesk.ts`. The desk accepts deposits of one specific fungible token and lets users withdraw them again. After your patch:

- only the configured token contract can report a deposit,
- a deposit is credited to the account that actually sent the tokens,
- tokens the desk refuses (over the per-account cap, or sent with an unknown message) are returned and never credited,
- a withdrawal reduces the balance immediately, and is restored only if the token transfer fails,
- the withdrawal callback can be called only by the desk itself, once per withdrawal.

The public interface stays exactly as it is.

## What you need to know

- **Fungible token (FT)**: a token where every unit is interchangeable, like a currency. On NEAR the standard is called NEP-141. A token is a contract with its own account, for example `usdt.testnet`.
- **ft_transfer_call / ft_on_transfer**: to deposit, a user asks the *token contract* to transfer tokens to the desk. The token contract then calls `ftOnTransfer(senderId, amount, msg)` on the desk. The number the desk returns is the *unused amount*, which the token contract sends back to the user.
- **Predecessor**: the account that directly called your method, from `near.predecessorAccountId()`. In a real deposit this is the token contract.
- **Signer**: the account that signed the original transaction, from `near.signerAccountId()`. It may be several contracts away from the current call and must not be used to decide who paid.
- **Current account**: the contract's own account, from `near.currentAccountId()`.
- **Cross-contract call and callback**: sending tokens out takes a call to the token contract that finishes in a later block. The desk gets the outcome in a second method, the callback. Other calls can run in between, and the callback is a public method like any other.
- **bigint**: token amounts are whole numbers written like `500n`.

## Your task

`src/TokenDesk.ts` works for honest users but has five flaws. Fix all of them.

1. **Fake token.** `ftOnTransfer` never checks who calls it. It must throw `Unknown token` unless `near.predecessorAccountId()` equals the token account given to the constructor.
2. **Wrong depositor.** Deposits are credited to `near.signerAccountId()`. They must be credited to the `senderId` argument. Throw `Invalid sender` if `senderId` is empty.
3. **Unused amount counted twice.** Each account may hold at most `DEPOSIT_CAP` (`1_000_000n`). The desk must credit only what fits under the cap and return the rest. The starter credits everything and still returns the excess.
4. **Unknown message.** Only `msg === ""` and `msg === "deposit"` are deposits. For any other message credit nothing and return the full `amount`.
5. **Withdrawal accounting.** `requestWithdraw(amount)` must subtract `amount` from the caller's balance at once. `onWithdrawResolved(id, succeeded)` must throw `Callback is private` unless the caller is the desk itself, `Unknown withdrawal` for an unknown id, and `Already resolved` if the withdrawal is not `PENDING`. On success it marks the withdrawal `DONE`. On failure it marks it `FAILED` and gives the amount back to the account.

```ts
constructor(tokenId: string)
ftOnTransfer(senderId: string, amount: bigint, msg: string): bigint   // returns the unused amount
requestWithdraw(amount: bigint): number                               // returns the withdrawal id
onWithdrawResolved(id: number, succeeded: boolean): void
balanceOf(account: string): bigint
getWithdrawal(id: number): Withdrawal | null
getTotalHeld(): bigint
getToken(): string
```

`getTotalHeld()` is the number of tokens the desk is responsible for: all balances plus all `PENDING` withdrawals. It goes up by the credited part of a deposit and down when a withdrawal is `DONE`.

## Example

```ts
// The desk accepts only usdt.testnet.
const desk = new TokenDesk("usdt.testnet");

// Real deposit: the token contract is the caller and names alice as the sender.
// predecessor = usdt.testnet
desk.ftOnTransfer("alice.testnet", 500n, "");        // returns 0n, alice has 500n

// Attack: mallory calls the desk directly.
// predecessor = mallory.testnet
desk.ftOnTransfer("mallory.testnet", 999999n, "");   // must throw "Unknown token"

// Withdrawal: predecessor = alice.testnet
const id = desk.requestWithdraw(200n);               // alice has 300n right away
desk.requestWithdraw(400n);                          // must throw "Insufficient balance"

// The token transfer failed. predecessor = the desk itself
desk.onWithdrawResolved(id, false);                  // alice has 500n again
desk.onWithdrawResolved(id, false);                  // must throw "Already resolved"
```

## Rules

- Do not rename the class, change method signatures, or change `DEPOSIT_CAP`.
- `ftOnTransfer` checks in this order: `Unknown token`, `Invalid sender`, `Invalid amount` (`amount` must be greater than `0n`), then the message, then the cap.
- When the sender is already at the cap, a deposit credits `0n` and returns the full amount. It does not throw.
- The cap limits deposits only. A refund from a failed withdrawal is always restored in full, even if it lifts the balance above the cap.
- `requestWithdraw` throws `Invalid amount` unless `amount > 0n`, then `Insufficient balance` if the caller's balance is too low. The account that withdraws is `near.predecessorAccountId()`. Withdrawal ids start at `0`.
- `onWithdrawResolved` checks in the order: `Callback is private`, `Unknown withdrawal`, `Already resolved`.
- A rejected call must change nothing.
- Error messages must contain the exact text shown above.

## For coders

- Runtime: TypeScript compiled with `tsc` in strict mode against a `near-sdk-js` shim (`near`, `LookupMap`, `assert`). Promises are not modelled: the tests play the token contract and the runtime by setting `predecessorAccountId`, `signerAccountId` and `currentAccountId` with `near._setContext` and calling `ftOnTransfer` and `onWithdrawResolved` directly.
- Methods use camelCase here; on chain they correspond to `ft_on_transfer` and a `#[private]`-style callback.
- Core invariant enforced by the hidden tests: `getTotalHeld()` equals the sum of all balances plus all `PENDING` withdrawal amounts, and never exceeds tokens received from the real token minus unused amounts returned minus completed withdrawals.
- The hidden tests also cover a relay scenario where the signer and the sender differ, cap arithmetic at the boundary, unknown messages, replayed and spoofed callbacks, and several overlapping withdrawals.
- Files: edit only `src/TokenDesk.ts`. The public tests are in `test/TokenDesk.t.ts`.
