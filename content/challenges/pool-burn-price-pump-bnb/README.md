# Fix a Pool Burn That Lets Anyone Pump the Price

This is a security mission. The contract already works. Your job is to find the hole and close it.

`PoolBurnToken` (PBT) is a BEP-20 token on BNB Smart Chain. It trades against BNB in a liquidity pool on a DEX. To make the token "deflationary", its developers added `burnPoolTokens`: it destroys some of the PBT sitting in the pool and then tells the pool to update its numbers. Fewer tokens in the pool means each remaining token is worth more BNB, and holders like that.

The problem: **anyone** can call `burnPoolTokens`, for **any** amount.

## How the attack works

A pool prices a token from the two balances it holds:

```text
price of 1 PBT in BNB  =  BNB in the pool / PBT in the pool
```

Start: the pool holds 1,000,000 PBT and 1,000 BNB.

```text
1. Mallory buys PBT with 1 BNB.            She gets about 999 PBT.
                                           Pool: 999,001 PBT and 1,001 BNB.
2. Mallory calls burnPoolTokens(almost everything).
                                           Pool: 1 tiny unit of PBT and 1,001 BNB.
                                           The price of PBT is now astronomically high.
3. Mallory sells her 999 PBT to the pool.  The pool pays her nearly all 1,001 BNB.
```

Mallory paid 1 BNB and walks away with about 1,001 BNB. The people who provided the liquidity are left with an empty pool. Several real tokens on BNB Chain lost their whole pool this way.

## What you need to know

- **Liquidity pool (pair)**: a contract holding two assets that anyone can swap against.
- **Reserves**: the balances the pool believes it holds. It uses them to calculate prices.
- **`sync()`**: a pool function that says "re-read your real balances and use them as reserves". The token calls it after a burn.
- **Burn**: destroying tokens. The balance and `totalSupply` both go down.
- **Access control**: checking `msg.sender` so only the right account can call a function.
- **Basis points (bps)**: hundredths of a percent. 100 bps is 1%, 10,000 bps is 100%.
- **Cooldown**: a minimum waiting time between two calls.

## Your task

Patch `burnPoolTokens` in `src/PoolBurnToken.sol`. Everything else in the file is correct and already provides what you need: the errors `NotOwner`, `BurnTooLarge` and `BurnCooldown`, the constants `MAX_BURN_BPS` and `BURN_COOLDOWN`, the variable `nextBurnTime` and the helper `maxPoolBurn()`.

After your fix `burnPoolTokens(amount)` must follow these rules, checked in this order:

1. Only the owner may call it. Anyone else gets `NotOwner()`.
2. A pair must be set, otherwise `PairNotSet()` (already there).
3. `amount` must be above 0, otherwise `ZeroAmount()` (already there).
4. If `block.timestamp < nextBurnTime`, revert with `BurnCooldown()`.
5. If `amount > maxPoolBurn()`, revert with `BurnTooLarge()`. `maxPoolBurn()` is 1% of the pool's current PBT balance.
6. On success set `nextBurnTime = block.timestamp + BURN_COOLDOWN`, burn the tokens from the pair and call `sync()` on the pair, as the function does today.

## Example

The pool holds 1,000,000 PBT. Time is `T`.

```text
burnPoolTokens(1)        by MALLORY -> reverts NotOwner()
burnPoolTokens(10,001)   by OWNER   -> reverts BurnTooLarge()      (1% is 10,000)
burnPoolTokens(10,000)   by OWNER   -> ok, pool holds 990,000, nextBurnTime = T + 1 day
burnPoolTokens(1)        by OWNER   -> reverts BurnCooldown()

one day later
burnPoolTokens(10,000)   by OWNER   -> reverts BurnTooLarge()      (1% is now 9,900)
burnPoolTokens(9,900)    by OWNER   -> ok
```

## Rules

- Do not rename the contract, functions, constants, variables, events or errors. The tests use these names.
- Do not remove `burnPoolTokens`. A legitimate, limited burn by the owner must still work, reduce `totalSupply` and sync the pool.
- Do not change `MAX_BURN_BPS` or `BURN_COOLDOWN`.
- A burn that is rejected must not change any state. In particular it must not start the cooldown.
- The first burn is allowed immediately (`nextBurnTime` starts at 0).
- Transfers, approvals and `setPair` must keep working exactly as before.

## For coders

Interface (unchanged):

```solidity
function burnPoolTokens(uint256 amount) external;   // the function to patch
function maxPoolBurn() public view returns (uint256);
function nextBurnTime() external view returns (uint256);
function setPair(address pair_) external;            // owner only, once

uint256 public constant MAX_BURN_BPS = 100;          // 1%
uint256 public constant BPS_DENOMINATOR = 10_000;
uint256 public constant BURN_COOLDOWN = 1 days;

error NotOwner();
error PairNotSet();
error ZeroAmount();
error BurnCooldown();
error BurnTooLarge();
```

Things to think about:

- An owner check alone still leaves the owner key able to empty the pool in one call. The cap and the cooldown limit the damage of a stolen key and prove to holders that the team cannot do it either.
- A cap alone is not a limit. 1% burned 400 times in one transaction removes 98% of the pool.
- Exactly `maxPoolBurn()` is allowed. Exactly at `nextBurnTime` is allowed.
- Update `nextBurnTime` before the external `sync()` call.

## What the tests check

- Public tests: normal token behaviour, a legitimate owner burn, a stranger being rejected, the 1% cap and the cooldown.
- Hidden tests run the real attack with an attacker contract, both as one big burn and as hundreds of small ones, and assert that the attacker makes no profit and the pool keeps its BNB. They also check the exact boundaries of the cap and the cooldown.

## How to work on it

1. Read `test/PoolBurnToken.t.sol` to see the pool the token is tested with.
2. Run the public tests on the untouched starter. Three fail. Each failing test names one missing rule.
3. Add the checks one at a time and rerun the tests.
