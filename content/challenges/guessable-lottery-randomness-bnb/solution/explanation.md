# Reference Solution Explanation

## Root cause

```solidity
uint256 index = uint256(
    keccak256(abi.encodePacked(block.timestamp, block.number, msg.sender, count))
) % count;
```

Hashing does not create randomness. It only hides structure. The output is fully decided by the
inputs, and here every input is known to the caller:

- `block.timestamp` and `block.number` are the same for every contract executed in the block.
- `msg.sender` is the caller's own address.
- `count` is public storage.

A contract can run the same line of code first, see the result, and call `draw` only when its own
ticket wins. Because `draw` could be called by anyone, at any block inside the window, the attacker
simply waits for a good block. With 5 tickets it needs about 5 tries. Validators have even more
power, since they choose the timestamp and the order of transactions.

The contract already stored a `commitment` and took a `secret` argument, but never compared them.

## Fix

```solidity
if (keccak256(abi.encodePacked(secret)) != commitment) revert InvalidReveal();

uint256 index = uint256(keccak256(abi.encodePacked(secret, count))) % count;
```

1. **Verify the reveal.** Only the value that was fixed before the first ticket was sold is
   accepted. A caller who does not know the secret cannot make `draw` succeed at all, so there is
   nothing to time.
2. **Derive the winner from the secret only.** The index depends on `secret` and on the number of
   tickets. It is the same in every block and for every caller, so choosing when or from where to
   call gives no advantage.

The check is placed after the existing time and state checks and before any state change, so a
failed call leaves `drawn` and `winner` untouched.

## Why players cannot predict the result

The players see only `commitment`, which is a hash. They cannot compute `secret` from it, and
without `secret` they cannot compute the index. The ticket count is mixed in so the result is not
fixed until sales close.

## What this does not solve

- **The operator knows the secret.** The operator can compute the winner for any ticket count and
  buy tickets until a chosen ticket wins. A single-party commit-reveal moves trust from "anyone"
  to "the operator". That is a large improvement over the starter, and it is not trustless.
- **The operator can refuse to reveal** an unwanted result. `refund` after `REVEAL_WINDOW` makes
  this pointless: no reveal means no winner, and everyone gets their money back.

Production lotteries on BNB Chain use a VRF oracle. The oracle returns a random value with a proof
that the contract verifies, and nobody, including the operator, can choose or predict it.

## Pitfalls

- Adding `block.prevrandao`, `blockhash` or `gasleft()` to the hash does not help. A calling
  contract can read all of them too.
- `if (secret != commitment)` compares the wrong things. The commitment is public, so that check
  would let anyone draw.
- Making `draw` operator-only without checking the secret still lets the operator pick a block.
