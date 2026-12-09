# Reference Solution Explanation

## Root cause

```solidity
function burnPoolTokens(uint256 amount) external {
    if (pair == address(0)) revert PairNotSet();
    if (amount == 0) revert ZeroAmount();

    balanceOf[pair] -= amount;
    totalSupply -= amount;
    IPair(pair).sync();
}
```

The function changes the balance of an account that is not the caller (the pool) and then forces
the pool to accept that balance as its new reserve. A constant product pool prices the token as
`reserveBnb / reserveToken`. Whoever can shrink `reserveToken` at will can set the price at will.

Nothing restricts the caller, the amount or the frequency. An attacker buys a few tokens, burns
the pool's token reserve down to almost nothing and sells: with `reserveToken` near zero, the swap
formula `tokensIn * reserveBnb / (reserveToken + tokensIn)` pays out almost the whole BNB reserve.

## Fix

```solidity
function burnPoolTokens(uint256 amount) external {
    if (msg.sender != owner) revert NotOwner();
    if (pair == address(0)) revert PairNotSet();
    if (amount == 0) revert ZeroAmount();
    if (block.timestamp < nextBurnTime) revert BurnCooldown();
    if (amount > maxPoolBurn()) revert BurnTooLarge();

    nextBurnTime = block.timestamp + BURN_COOLDOWN;
    balanceOf[pair] -= amount;
    totalSupply -= amount;

    IPair(pair).sync();
}
```

Three independent limits, each closing a different path:

1. **Who**: `NotOwner()`. A random wallet (or an attacker contract inside one transaction) cannot
   move the price at all. This alone stops the public exploit.
2. **How much**: `BurnTooLarge()`. One burn removes at most 1% of the pool's token balance, so one
   burn moves the price by about 1%. The limit is computed from the pool's current balance, so it
   shrinks together with the pool.
3. **How often**: `BurnCooldown()`. Without it the cap is meaningless: 1% taken 400 times in a loop
   removes about 98% of the pool in a single transaction. With one burn per day the pool can lose
   at most 1% per day, and everybody can see it coming.

Limits 2 and 3 matter even though the function is already owner-only. Owner keys get stolen, and a
token whose owner can wipe the pool in one call is a rug pull waiting to happen. Bounding the
privileged action turns "trust the team" into something holders can verify in the code.

## Order of operations

All five checks run before any write, so a rejected call leaves no trace. In particular
`nextBurnTime` is only set when the burn really happens; setting it earlier would let a failed
call block the next legitimate burn. It is written before the external `sync()` call (checks,
effects, interactions), so even a pair contract that called back into the token would find the
cooldown already active.

## Pitfalls

- `amount > totalSupply * MAX_BURN_BPS / BPS_DENOMINATOR`: 1% of the total supply can be most of
  the pool if the pool holds only a small share of the supply.
- Using `<=` for the cooldown check blocks a burn exactly at `nextBurnTime`; using `>=` for the
  cap blocks the exact maximum.
- Deleting the function also "passes" the exploit tests but fails the tests for the legitimate
  burn. A patch should remove the vulnerability, not the feature.
- Dropping the `sync()` call: the pool would keep stale reserves, and the next trader could
  `skim`-style arbitrage the difference on a real DEX pair.
