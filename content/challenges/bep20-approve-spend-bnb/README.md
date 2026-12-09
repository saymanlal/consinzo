# BEP-20 Allowances: Approve and Transfer From

When you swap tokens on a BNB Chain exchange, the exchange's contract pulls the tokens out of your wallet for you. It can only do that because you first gave it permission, with a limit. That permission is called an allowance. In this challenge you add allowances to a token that can already hold and send coins.

## What you will build

Three functions on the `AllowanceToken` contract:

- `approve` lets a wallet say "this other address may spend up to N of my coins".
- `allowance` tells anyone how much permission is left.
- `transferFrom` lets the approved address actually move the coins, and uses up the permission.

Balances, `transfer` and the internal helper `_transfer` are already written for you.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It is the same as Ethereum's ERC-20.
- **Owner**: the wallet that holds the coins.
- **Spender**: the address allowed to move the owner's coins, often an exchange or launchpad contract.
- **Allowance**: how many coins a spender may still move for an owner.
- **Router**: the exchange contract that calls `transferFrom` during a swap.
- **Nested mapping**: a table inside a table. Here: owner, then spender, then amount.
- **`msg.sender`**: the address that called the current function.
- **`type(uint256).max`**: the biggest number a `uint256` can hold. As an allowance it means "unlimited".
- **Revert**: stop the call and undo every change it made.

## Your task

Open `src/AllowanceToken.sol` and fill in the three functions marked `TODO`.

1. In `approve`, set the allowance from `msg.sender` to `spender` to exactly `amount`. Replace the old value.
2. In `approve`, emit `Approval(msg.sender, spender, amount)` and return `true`.
3. In `allowance`, return the stored allowance for `owner` and `spender`.
4. In `transferFrom`, read the allowance that `from` gave to `msg.sender`.
5. If that allowance is not `type(uint256).max`, revert with `InsufficientAllowance()` when it is smaller than `amount`. Otherwise store the reduced allowance.
6. Move the coins with `_transfer(from, to, amount)` and return `true`.

## Example

```text
ALICE holds 1000
approve(ROUTER, 300)                      by ALICE  -> allowance(ALICE, ROUTER) = 300
transferFrom(ALICE, POOL, 200)            by ROUTER -> POOL 200, allowance now 100
transferFrom(ALICE, POOL, 150)            by ROUTER -> reverts InsufficientAllowance()
approve(ROUTER, 50)                       by ALICE  -> allowance is 50, not 150
approve(ROUTER, type(uint256).max)        by ALICE
transferFrom(ALICE, POOL, 100)            by ROUTER -> allowance stays type(uint256).max
```

## Rules

- Do not change `transfer`, `_transfer`, the events or the errors.
- `approve` overwrites. It never adds to the previous allowance.
- An allowance of `type(uint256).max` is never decreased.
- Use `_transfer` to move coins, so the zero address and balance checks still apply.

## For coders

Signatures:

```solidity
function approve(address spender, uint256 amount) external returns (bool)
function allowance(address owner, address spender) external view returns (uint256)
function transferFrom(address from, address to, uint256 amount) external returns (bool)

event Approval(address indexed owner, address indexed spender, uint256 value);
error InsufficientAllowance();
```

Edge cases:

- The mapping is `_allowances[owner][spender]`. In `transferFrom` that is `_allowances[from][msg.sender]`. Swapping the keys is a serious bug: a spender could use permission that was never granted.
- Spending the whole allowance leaves exactly 0. Any further pull reverts.
- If the allowance is fine but `from` has too few coins, `_transfer` reverts with `InsufficientBalance(available, needed)`. Because the whole call reverts, the allowance change is undone too.
- After the `current < amount` check, the subtraction can be `unchecked`.
- Setting an allowance to a new non-zero value while an old one exists has a known front-running risk. Real tokens often add `increaseAllowance`/`decreaseAllowance` helpers. They are out of scope here.
- The test runner does not capture logs, so events are not graded automatically. Emit `Approval` anyway: wallets use it to list approvals.
