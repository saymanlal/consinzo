# How the reference solution works

`tip` follows the checks, effects, interactions order.

## 1. Checks

- `if (msg.value == 0) revert ZeroTip();` A tip with no ETH is meaningless and would only spam the event feed that social apps index.
- `if (creator == address(0)) revert InvalidCreator();` ETH sent to the zero address is lost forever, and it is almost always a front-end bug (an empty field), so the contract refuses it.

The zero-value check runs first, so an empty call with an empty address reports `ZeroTip()`.

## 2. Effects

- `receivedBy[creator] += msg.value;` keeps a lifetime total per creator that other contracts and apps can read.
- `emit Tipped(msg.sender, creator, msg.value, memo);` writes the public record. `from` and `creator` are `indexed`, so an indexer can quickly answer "all tips to this creator" or "all tips from this fan". The memo stays in the event data, where the full string is readable.

State is updated before the external call. If the creator is a contract that calls back into `TipWithMemo` during the payment, it already sees the final, consistent state. This habit is what prevents reentrancy bugs in bigger contracts.

## 3. Interaction

- `(bool ok, ) = creator.call{value: msg.value}("");` forwards the whole tip immediately, so the contract never holds user funds. `call` passes along the remaining gas. `transfer` and `send` pass only 2300 gas, which is not enough for smart contract wallets that do any work when paid (the hidden test uses one that writes to storage).
- `if (!ok) revert TransferFailed();` A low-level call does not revert on its own when the receiver refuses ETH; it just returns `false`. Ignoring that would record a tip that was never paid and leave the ETH stuck in this contract. Reverting undoes the `receivedBy` update and the event too, and the fan keeps their ETH.
