# NEAR Multisig Wallet with Expiring Payment Requests

A normal wallet has one owner: whoever holds the key can spend everything. Teams, DAOs and families usually want something safer, where money only moves when several people agree. A smart contract that enforces this is called a multisig wallet. In this challenge you build one for NEAR in TypeScript: members propose payments, other members confirm them, and a payment is released only when enough confirmations have been collected and the request has not gone stale.

## What you will build

A class `MultisigWallet` in `src/MultisigWallet.ts` with:

- a fixed list of members and a threshold (how many confirmations a payment needs),
- a wallet balance that anyone can top up,
- payment requests that move through `PENDING` to `EXECUTED` or `CANCELLED`,
- per-member confirmations that can be given once and taken back,
- an expiry time on every request.

Payouts are recorded in an internal ledger (`paidOut`), so the whole contract can be tested without real token transfers.

## What you need to know

- **Account**: a named identity on NEAR, such as `alice.testnet`.
- **Predecessor**: the account that called your method. Read it with `near.predecessorAccountId()`. This is "the caller" everywhere below.
- **Attached deposit**: NEAR tokens sent along with a call. Read it with `near.attachedDeposit()`. Amounts are `bigint` values such as `100n`.
- **Block timestamp**: the current time on chain in nanoseconds, from `near.blockTimestamp()`.
- **LookupMap**: a key-value store that lives in contract storage. `get(key)` returns the value or `null`.
- **assert(condition, message)**: throws an error with `message` when the condition is false. A thrown error cancels the whole call.
- **Threshold**: the number of confirmations required. With 3 members and a threshold of 2 the wallet is "2-of-3".

## Your task

Implement every method marked `TODO` in `src/MultisigWallet.ts`.

```ts
constructor(members: string[], threshold: number)
deposit(): bigint
addRequest(receiver: string, amount: bigint, ttlNs: bigint): number
confirm(id: number): number
revoke(id: number): number
execute(id: number): bigint
cancel(id: number): void
getRequest(id: number): PaymentRequest | null
hasConfirmed(id: number, account: string): boolean
isMember(account: string): boolean
getThreshold(): number
getMemberCount(): number
getBalance(): bigint
paidOut(account: string): bigint
```

1. **constructor**: `members` must contain at least one account, no empty strings and no duplicates, otherwise throw `Invalid members`. `threshold` must be a whole number from `1` to `members.length`, otherwise throw `Invalid threshold`.
2. **deposit()**: anyone may call it. The attached deposit must be greater than `0n` (`Deposit required`). Add it to the wallet balance and return the new balance.
3. **addRequest(receiver, amount, ttlNs)**: opens a payment request and returns its id. Ids start at `0` and go up by one. The request expires at `near.blockTimestamp() + ttlNs`. The proposer's own confirmation is recorded immediately, so a new request has `confirmations = 1`. Errors: `Invalid receiver` for an empty receiver, `Invalid amount` unless `amount > 0n`, `Invalid ttl` unless `ttlNs > 0n`. The wallet does not need to hold the amount yet.
4. **confirm(id)**: records the caller's confirmation and returns the new confirmation count. Throw `Already confirmed` if the caller confirmed before.
5. **revoke(id)**: removes the caller's confirmation and returns the new count. Throw `Not confirmed` if the caller has no confirmation on this request.
6. **execute(id)**: needs `confirmations >= threshold` (`Not enough confirmations`) and a wallet balance of at least `amount` (`Insufficient funds`). Marks the request `EXECUTED`, subtracts `amount` from the wallet balance, adds it to `paidOut(receiver)` and returns `amount`. Reaching the threshold never executes automatically: a member must call `execute`.
7. **cancel(id)**: marks the request `CANCELLED`. The proposer may cancel at any time while it is `PENDING`. Any other member may cancel only after it has expired, otherwise throw `Only proposer`.
8. **Views**: `getRequest` returns `null` for an unknown id. `hasConfirmed` returns `false` for unknown ids and accounts.

## Example

```ts
// alice deploys a 2-of-3 wallet
const wallet = new MultisigWallet(["alice.testnet", "bob.testnet", "carol.testnet"], 2);

// anyone funds it with 1000 attached
wallet.deposit();                                   // 1000n

// alice asks to pay dave 400, valid for 500 nanoseconds
const id = wallet.addRequest("dave.testnet", 400n, 500n);   // 0, confirmations = 1

wallet.execute(id);     // throws "Not enough confirmations"

// bob confirms and executes
wallet.confirm(id);     // 2
wallet.execute(id);     // 400n

wallet.getBalance();              // 600n
wallet.paidOut("dave.testnet");   // 400n
wallet.getRequest(id)?.status;    // "EXECUTED"
```

## Rules

- The caller is always `near.predecessorAccountId()`.
- `addRequest`, `confirm`, `revoke`, `execute` and `cancel` are for members only. A non-member always gets `Not a member`, whatever else is wrong with the call.
- `confirm`, `revoke`, `execute` and `cancel` check in this order:
  1. caller is a member (`Not a member`),
  2. the request exists (`Unknown request`),
  3. its status is `PENDING` (`Request closed`),
  4. it has not expired (`Request expired`), for `confirm` and `execute` only,
  5. the rule of that method.
- A request is expired when `near.blockTimestamp() >= expiresAt`. Expiry does not change the stored status; an expired request stays `PENDING` until it is cancelled.
- `revoke` and `cancel` work on expired requests.
- `addRequest` validates in the order: member, receiver, amount, ttl.
- A failed call must leave all state unchanged.
- Error messages must contain the exact text shown above.

## For coders

- Runtime: TypeScript compiled with `tsc` in strict mode and executed against a `near-sdk-js` shim that provides `near`, `LookupMap` and `assert`. There are no promises or real transfers in this challenge.
- Suggested storage: `LookupMap<boolean>` for members, `LookupMap<PaymentRequest>` keyed by `String(id)`, `LookupMap<boolean>` for confirmations keyed by `` `${id}:${account}` ``, `LookupMap<bigint>` for payouts.
- `LookupMap.get` returns a stored object by reference in the test shim but a deserialised copy on chain. Always write the request back with `set` after changing it.
- Invariant checked by the hidden tests: wallet balance plus the sum of all payouts equals the sum of all deposits, and `confirmations` always equals the number of members for which `hasConfirmed` is true.
- Tests live in `test/MultisigWallet.t.ts`. They set the caller, deposit and time with `near._setContext({...})`.
