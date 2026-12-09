# Randomness on Chain (BNB Chain / Solidity)

BNB Smart Chain runs the EVM, and the EVM is deterministic: every validator must get the same
result from the same transaction. A contract therefore has no private source of randomness.

## Values that look random and are not

| Value | Who knows or controls it |
| --- | --- |
| `block.timestamp` | Every contract in the block reads it. The validator chooses it within limits. |
| `block.number` | Everyone. |
| `blockhash(n)` | Everyone, once block `n` exists. |
| `block.prevrandao` | Every contract in the block reads it. |
| `msg.sender`, `tx.origin` | The caller, who can also create many addresses. |
| Contract storage | Everyone. `private` only hides a variable from other contracts, not from readers of the chain. |

Putting these through `keccak256` does not change who knows them.

## The "check first, then call" attack

An attacking contract computes the lottery's formula itself. If the outcome is good it calls the
lottery in the same transaction. If not, it stops. Because both run in the same block, they see
the same inputs. This is listed as SWC-120.

## Commit-reveal

1. **Commit**: publish `commitment = keccak256(abi.encodePacked(secret))`.
2. Wait until all inputs that players control are fixed (ticket sales are closed).
3. **Reveal**: publish `secret`. The contract checks the hash and uses the secret as its seed.

The committer cannot change the secret after seeing the tickets. Others cannot learn the secret
from the hash. Add a deadline and a refund path for the case where the reveal never comes.

## VRF oracles

A verifiable random function oracle returns a random number together with a cryptographic proof.
The contract requests a value in one transaction and receives it in a later one. No player,
operator or validator can predict or choose the value. Use this for any game with real value.

Further reading:

- SWC-120 Weak Sources of Randomness: https://swcregistry.io/docs/SWC-120/
- Solidity block and transaction properties: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#block-and-transaction-properties
