# Fix a Lottery Whose Winner Can Be Predicted

`LuckyDraw` is a raffle on BNB Smart Chain. Players buy tickets with BNB. After ticket sales end, one ticket is drawn and its owner takes the whole pot.

The draw is supposed to be random. It is not. Anyone can work out which ticket would win before they call `draw`, and call it only when the answer is their own ticket. Your job is to fix the draw.

## What you need to know

- **Deterministic**: every node on the chain must compute the same result for the same transaction. So a contract cannot roll dice. Any "random" number it computes comes from inputs, and whoever knows the inputs knows the number.
- **`block.timestamp` and `block.number`**: the time and height of the current block. Every contract called in that block reads the same values. Validators also have some freedom in choosing the timestamp.
- **`msg.sender`**: the caller. The caller knows its own address, and can try many addresses.
- **`keccak256`**: a hash function. The same input always gives the same 32-byte output. You cannot go backwards from the output to the input.
- **Commit-reveal**: a two-step way to fix a value before anyone can see it. First you publish the hash of a secret (the commitment). Later you publish the secret itself (the reveal). Everyone can hash the secret and check that it matches the commitment, so you cannot change your mind in between.
- **Modulo (`%`)**: the remainder of a division. `x % count` is always a number from 0 to `count - 1`, which makes it usable as a ticket index.

## The bug

The starter picks the winner like this:

```solidity
uint256 index = uint256(
    keccak256(abi.encodePacked(block.timestamp, block.number, msg.sender, count))
) % count;
```

All four inputs are known to the caller at the moment of the call. An attacker deploys a small contract that buys a ticket, then does this in every block after sales end:

```text
compute the same hash with its own address
if the index points at my ticket -> call draw(), then claimPrize()
otherwise                        -> do nothing and try again in the next block
```

The attacker wins every time. The `secret` argument of `draw` and the stored `commitment` are there to prevent this, but the starter never uses them.

## Your task

Patch `draw` in `src/LuckyDraw.sol`.

1. Check the reveal. If `keccak256(abi.encodePacked(secret))` is not equal to `commitment`, revert with `InvalidReveal()`.
2. Compute the winning index from the secret and the ticket count only:
   `uint256(keccak256(abi.encodePacked(secret, count))) % count`
   where `count` is `players.length`.
3. Do not use `block.timestamp`, `block.number`, `msg.sender` or any other block or transaction value to pick the winner.

Keep the checks that are already in `draw`, in the same order, and put the reveal check after them.

## Example

The operator picks a secret `S` and deploys the lottery with `commitment = keccak256(S)`.

```text
buyTicket()   by ALICE, BOB, CAROL   -> 3 tickets, indexes 0, 1, 2
... sales end ...
draw(guess)   by MALLORY             -> reverts InvalidReveal()
draw(S)       by OPERATOR            -> index = keccak256(S, 3) % 3, say 1 -> winner is BOB
claimPrize()  by BOB                 -> BOB receives the pot
```

The same secret and the same number of tickets always give the same winner, whatever the block and whoever sends the transaction.

## Rules

- Do not rename the contract, functions, events or errors. The tests use these names.
- `draw` works only from `salesEnd` until `salesEnd + REVEAL_WINDOW` (1 day). Before that it reverts with `SalesStillOpen()`, after that with `RevealWindowClosed()`.
- `draw` reverts with `AlreadyDrawn()` on a second call and with `NoPlayers()` when no ticket was sold.
- Anyone may send the `draw` transaction, as long as they provide the correct secret.
- A failed `draw` must not change `drawn` or `winner`.
- `buyTicket`, `claimPrize` and `refund` already work. You do not need to change them.

## How to work on it

1. Read `src/LuckyDraw.sol`. The `TODO: VULNERABLE` comment marks the problem.
2. Read the public tests in `test/LuckyDraw.t.sol`. They are read-only and show how the operator creates the commitment.
3. Patch `draw` and run the public tests.
4. Submit. The hidden suite runs the attack: a contract that predicts the old "random" number block after block and tries to trigger the draw in its favour.

## For coders

Interface (unchanged):

```solidity
constructor(bytes32 commitment_, uint256 ticketPrice_, uint256 salesEnd_)
function buyTicket() external payable;
function draw(bytes32 secret) external;
function claimPrize() external;
function refund() external;
function playerCount() external view returns (uint256);
function players(uint256 index) external view returns (address);
function winner() external view returns (address);
function drawn() external view returns (bool);
```

Notes:

- The commitment is `keccak256(abi.encodePacked(secret))` with a `bytes32` secret. Sending the commitment itself as the secret must fail.
- Commit-reveal with one party has a known limit: the operator knows the secret, so the operator could buy tickets to move the result, or refuse to reveal. The refund after `REVEAL_WINDOW` covers the second case. For lotteries with real money, use a verifiable random function (VRF) oracle, which gives randomness that neither the operator nor the players can predict or choose.
