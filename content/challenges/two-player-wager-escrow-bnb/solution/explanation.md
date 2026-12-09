# Solution: WagerEscrow

## 1. A status field drives everything

Each match has a `Status`: `Open` after creation, `Joined` after the opponent pays, and one of three final states: `Settled`, `Cancelled` or `Refunded`. Every function starts with a check that the match is in the one status it can act on:

| Function | Required status | New status |
| --- | --- | --- |
| `joinMatch` | `Open` | `Joined` |
| `cancelMatch` | `Open` | `Cancelled` |
| `declareWinner` | `Joined` | `Settled` |
| `claimTimeout` | `Joined` | `Refunded` |

Because nothing ever moves a match back to `Open` or `Joined`, a second settle, cancel or refund always fails with `WrongStatus`. That one rule covers the whole "cannot happen twice" requirement. An unknown id has status `None`, so it is rejected too.

## 2. joinMatch

- `msg.sender == m.opponent`: the creator named a specific opponent. A stranger must not be able to take their place.
- `msg.value == m.stake`: both sides of the bet must be equal, otherwise the winner's prize would not be what both agreed on.
- `joinedAt = block.timestamp`: the timeout clock starts here.

## 3. declareWinner

- Only `m.referee` can call it. The players cannot decide for themselves.
- `winner` must be `m.creator` or `m.opponent`. Without this check a dishonest referee could send the pot to their own address.
- The status becomes `Settled` before `_send(winner, 2 * stake)`. If the winner is a contract that calls back into the escrow, the status check already fails.

## 4. cancelMatch

Only the creator, and only while the match is still `Open`. After the opponent has joined, cancelling would let the creator back out of a game they might be losing. The full stake goes back to the creator.

## 5. claimTimeout

The refund opens once `block.timestamp >= joinedAt + TIMEOUT`. Each player receives exactly their own stake, so nobody profits from the referee's silence. Anyone may trigger it, because the money can only go to the two players.

## 6. Paying out

`_send` uses `call{value: amount}("")` and reverts with `TransferFailed` if the transfer fails. Since storage is always updated before the call, the contract follows the checks-effects-interactions pattern everywhere.
