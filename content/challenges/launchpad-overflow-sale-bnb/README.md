# Launchpad Token Sale with the Overflow Method

New projects on BNB Smart Chain often sell their token through a launchpad before it trades on an exchange. A popular way to run such a sale is the overflow method. Everyone may put in as much BNB as they like. If the sale receives more BNB than the project wants, nobody is turned away. Instead, everyone gets a fair share of the tokens and the BNB that was not needed comes back to them.

In this challenge you build that sale contract.

## What you will build

A contract called `OverflowSale` with four functions:

- `deposit`: a buyer commits BNB while the sale is open.
- `allocationOf`: shows how many tokens and how much refund a buyer gets.
- `claim`: after the sale, a buyer collects tokens and refund.
- `withdrawRaised`: after the sale, the project owner collects the raised BNB and any unsold tokens.

The constructor, the storage variables, the events and the errors are already written.

## What you need to know

- **BNB and wei**: BNB is the coin of BNB Smart Chain. Contracts count it in wei. 1 BNB is 10^18 wei, written `1 ether` in Solidity.
- **BEP-20**: the token standard on BNB Smart Chain. The token being sold is a BEP-20 token that already sits in the sale contract.
- **Commit**: to send BNB into the sale. The amount is recorded in `committed[user]`.
- **Raise target (`raiseTarget`)**: the amount of BNB the project wants to raise.
- **Oversubscribed**: more BNB was committed than the raise target. The extra BNB is the overflow.
- **Pro rata**: in proportion. If you committed 10% of all BNB, you get 10% of the tokens.
- **`payable`**: a function that can receive BNB. The amount sent is `msg.value`.
- **`block.timestamp`**: the time of the current block in seconds. The sale uses it to know whether it is open.
- **Integer division**: Solidity has no fractions. `7 / 2` is `3`. Results are always rounded down.

## How the overflow method works

Let `c` be what one buyer committed and `total` be what everyone committed.

**Case 1: `total` is less than or equal to `raiseTarget`.** All BNB is used at the fixed price.

```text
tokens = c * tokensForSale / raiseTarget
refund = 0
```

**Case 2: `total` is greater than `raiseTarget`.** Tokens are shared and the overflow is returned.

```text
tokens = c * tokensForSale / total
refund = c * (total - raiseTarget) / total
```

## Your task

Open `src/OverflowSale.sol` and fill in every `TODO`.

### `deposit()`

1. Revert with `SaleNotStarted()` if `block.timestamp` is before `startTime`.
2. Revert with `SaleEnded()` if `block.timestamp` is at or after `endTime`.
3. Revert with `ZeroAmount()` if `msg.value` is 0.
4. Add `msg.value` to `committed[msg.sender]` and to `totalCommitted`.
5. Emit `Deposited(msg.sender, msg.value)`.

### `allocationOf(user)`

Return `(tokens, refund)` using the two formulas above, with the current values of `committed[user]` and `totalCommitted`.

### `claim()`

1. Revert with `SaleNotEnded()` if `block.timestamp` is before `endTime`.
2. Revert with `NothingToClaim()` if the caller committed nothing.
3. Revert with `AlreadyClaimed()` if the caller has claimed before.
4. Set `claimed[msg.sender]` to true.
5. Send the tokens with `saleToken.transfer` and the refund in BNB. Revert with `TransferFailed()` if either one fails.
6. Emit `Claimed(msg.sender, tokens, refund)`.

### `withdrawRaised()` (owner only)

1. Revert with `SaleNotEnded()` if `block.timestamp` is before `endTime`.
2. Revert with `AlreadyWithdrawn()` on a second call. Set `raisedWithdrawn` to true.
3. `bnbAmount` is the smaller of `totalCommitted` and `raiseTarget`.
4. `unsoldTokens` is `tokensForSale - bnbAmount * tokensForSale / raiseTarget`.
5. Send `unsoldTokens` and `bnbAmount` to the owner. Revert with `TransferFailed()` on failure.
6. Emit `RaisedWithdrawn(bnbAmount, unsoldTokens)`.

## Example

The project wants 100 BNB and sells 1,000,000 tokens (10,000 tokens per BNB).

Undersubscribed sale:

```text
deposit 30 BNB   by ALICE
deposit 20 BNB   by BOB        -> total 50 BNB, below the target
claim()          by ALICE      -> 300,000 tokens, no refund
withdrawRaised() by OWNER      -> 50 BNB and the 500,000 unsold tokens
```

Oversubscribed sale:

```text
deposit 150 BNB  by ALICE
deposit 50 BNB   by BOB        -> total 200 BNB, twice the target
claim()          by ALICE      -> 750,000 tokens and 75 BNB back
claim()          by BOB        -> 250,000 tokens and 25 BNB back
withdrawRaised() by OWNER      -> 100 BNB, no unsold tokens
```

## Rules

- Do not rename the contract, functions, events or errors. The tests use these names.
- Use exactly the formulas above. Multiply first, then divide.
- Deposits are allowed while `startTime <= block.timestamp < endTime`. Claims and the owner withdrawal are allowed from `endTime` on.
- A buyer may deposit several times. The amounts add up.
- Each buyer can claim once. The owner can withdraw once.
- Buyers and the owner may act in any order after the sale. Every one of them must be paid, whoever goes first.
- A claim that cannot deliver its refund must revert as a whole, so the buyer is not marked as claimed.

## How to work on it

1. Read the starter contract. The constructor shows what each variable means.
2. Write `deposit` first and run the public tests. Then `allocationOf`, then `claim`, then `withdrawRaised`.
3. The public tests in `test/OverflowSale.t.sol` are read-only. Read them to see how the sale is set up and funded with tokens.
4. Submit. The hidden suite checks more cases: a sale that lands exactly on the target, amounts that do not divide evenly, a buyer contract that tries to claim twice, and a sale with no buyers.

## For coders

Signatures:

```solidity
constructor(IBEP20 saleToken_, uint256 raiseTarget_, uint256 tokensForSale_, uint256 startTime_, uint256 endTime_)
function deposit() external payable;
function allocationOf(address user) public view returns (uint256 tokens, uint256 refund);
function claim() external;
function withdrawRaised() external;   // owner only
```

Edge cases:

- `totalCommitted == raiseTarget` is not an overflow. Use case 1.
- Rounding: both formulas round down. All refunds together are then at most `totalCommitted - raiseTarget`, so the owner's `raiseTarget` and every refund can always be paid. A few wei of BNB or tokens may stay in the contract as dust.
- Do not compute the refund as "committed minus the BNB used". That rounds the refund up, and the last buyer to claim can find the contract a few wei short.
- Sending BNB with `call` runs code in the receiver. Update `claimed` and `raisedWithdrawn` before you send anything.
- `allocationOf` returns `(0, 0)` for an address that committed nothing, and must not divide by zero when nobody has committed.
- The test runner does not capture logs, so events are not graded automatically. Emit them anyway.
