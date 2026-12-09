# Reflection Token That Rewards Every Holder

Some tokens on BNB Chain pay their holders just for holding. Every time anyone makes a transfer, a small fee is taken and shared among all holders, in proportion to how much each one holds. Nobody has to claim anything: balances simply grow.

A contract cannot loop over thousands of holders on every transfer, because that would cost far too much gas. Reflection tokens solve this with a clever piece of accounting. In this challenge you build it.

## What you will build

A token contract called `ReflectToken`. The BEP-20 wrapper functions (`approve`, `transfer`, `transferFrom`, `totalSupply`) are already written. You write the accounting underneath them:

- `balanceOf`, `totalFees` and `tokenFromReflection`
- `excludeFromReward` and `includeInReward`
- the internal `_transfer`, `_getRate` and `_getCurrentSupply`

## What you need to know

- **Token**: a contract that keeps a balance for every address.
- **BEP-20**: the standard set of token functions on BNB Chain, such as `transfer` and `balanceOf`.
- **Fee in basis points (bps)**: hundredths of a percent. 200 bps = 2%.
- **Reflection**: sharing a fee among all holders by changing one number instead of every balance.
- **Excluded account**: an address that does not earn reflections, such as a liquidity pool or an exchange wallet.

### The trick: two kinds of units

The contract counts in two units at the same time.

- **Token units ("t")**: what people see. `_tTotal` is the total supply and never changes.
- **Reflected units ("r")**: a much bigger internal number. `_rTotal` starts as a huge multiple of the supply.

A normal holder's balance is stored only in reflected units, in `_rOwned`. To show a balance, the contract divides by the **rate**:

```
rate    = reflected supply / token supply
balance = _rOwned[account] / rate
```

When a transfer pays a fee, the contract removes the fee from `_rTotal`. The reflected supply shrinks, so the rate drops, so every holder's stored `_rOwned` is now worth a few more tokens. One storage write has paid everybody.

### Excluded accounts

An excluded account keeps a plain token balance in `_tOwned`, and `balanceOf` returns that number directly. It never grows by itself. Its `_rOwned` is still updated on every transfer, and both of its numbers are left out when the rate is computed. That way the fee is shared only among the accounts that still earn.

## Your task

1. `balanceOf(account)`: return `_tOwned[account]` for an excluded account. For everyone else return `tokenFromReflection(_rOwned[account])`.
2. `totalFees()`: return `_tFeeTotal`.
3. `tokenFromReflection(rAmount)`: revert with `AmountExceedsTotalReflections()` if `rAmount > _rTotal`, otherwise return `rAmount / _getRate()`.
4. `_getCurrentSupply()`: start from `(_rTotal, _tTotal)` and subtract the `_rOwned` and `_tOwned` of every excluded account. If the numbers stop making sense, return `(_rTotal, _tTotal)` instead (see "For coders").
5. `_getRate()`: reflected supply divided by token supply, using `_getCurrentSupply()`.
6. `_transfer(from, to, tAmount)`:
   - revert with `ZeroAddress()` if either address is zero, `ZeroAmount()` if the amount is zero, `InsufficientBalance()` if `balanceOf(from) < tAmount`;
   - `tFee = tAmount * reflectionFeeBps / 10,000` and `tTransferAmount = tAmount - tFee`;
   - read the rate once, before changing anything, and convert the amount and the fee to reflected units;
   - take the full reflected amount from `_rOwned[from]` and add the reflected amount minus the reflected fee to `_rOwned[to]`;
   - if `from` is excluded also take `tAmount` from `_tOwned[from]`; if `to` is excluded also add `tTransferAmount` to `_tOwned[to]`;
   - subtract the reflected fee from `_rTotal`, add `tFee` to `_tFeeTotal`;
   - emit `Transfer(from, to, tTransferAmount)`.
7. `excludeFromReward(account)`: owner only. Revert with `AlreadyExcluded()` or, when the list already holds `MAX_EXCLUDED` (20) accounts, `TooManyExcluded()`. Copy the account's current token balance into `_tOwned`, mark it excluded and add it to `_excluded`.
8. `includeInReward(account)`: owner only. Revert with `NotExcluded()` if it is not excluded. Bring the account back with exactly the balance it has now, without changing anyone else's balance, then clear `_tOwned`, unmark it and remove it from `_excluded`.

## Example

The supply is 1,000,000 tokens and the fee is 2%. Alice holds 100,000, Bob holds 300,000 and the owner holds the rest.

- Alice sends Carol 10,000. The fee is 200 tokens. Carol receives 9,800.
- Those 200 tokens are shared among all holders. Bob holds about 30% of the supply, so Bob's balance grows by about 60 tokens without Bob doing anything.
- The owner excludes a pool address, then sends it 50,000. The pool shows exactly 49,000 and stays at 49,000 however many transfers other people make.
- The owner includes the pool again. Its balance is still 49,000 at that moment, and from the next transfer on it earns like everyone else.

## Rules

- `totalSupply()` never changes. Fees are shared, never burned or minted.
- The balances of all accounts always add up to the total supply, apart from a few wei of rounding.
- Excluded accounts never earn. Their balance changes only when they send or receive.
- Including an account again must not give it the rewards it missed, and must not change any other balance.
- Only the owner can exclude or include. Other callers get `NotOwner()`.
- Use the custom errors already declared. Do not change the constructor or the BEP-20 wrapper functions.

## For coders

```solidity
function balanceOf(address account) public view returns (uint256);
function totalFees() external view returns (uint256);
function tokenFromReflection(uint256 rAmount) public view returns (uint256);
function isExcludedFromReward(address account) external view returns (bool);
function excludeFromReward(address account) external; // onlyOwner
function includeInReward(address account) external;   // onlyOwner
```

- `_rTotal` starts as `MAX - (MAX % supply)`, the largest multiple of the supply that fits in a `uint256`, so the first rate divides exactly.
- `_getCurrentSupply()` falls back to `(_rTotal, _tTotal)` in three cases: an excluded account's `_rOwned` or `_tOwned` is larger than what is left, the remaining token supply is zero, or the remaining reflected supply is below `_rTotal / _tTotal`.
- The excluded list is capped at 20 entries because every rate calculation loops over it.
- In `includeInReward`, the account's old `_rOwned` was recorded at older rates and is worth more tokens today than its real balance. Compute `freshR = _tOwned[account] * rate` while the account is still excluded, set `_rTotal = _rTotal - _rOwned[account] + freshR`, then store `freshR`. The rate for everyone else stays the same.
- To remove an address from `_excluded`, overwrite it with the last entry and `pop()`.

## How to work on it

Edit `src/ReflectToken.sol`. The public tests in `test/ReflectToken.t.sol` show the expected numbers for all four transfer cases (normal or excluded sender, normal or excluded recipient). Start with `_getCurrentSupply`, `_getRate`, `tokenFromReflection` and `balanceOf`, because every other test depends on them, then write `_transfer`, and finish with the two exclusion functions.
