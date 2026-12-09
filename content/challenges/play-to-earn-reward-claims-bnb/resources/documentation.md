# Play-to-Earn Reward Claims (BNB Chain / Solidity)

GameFi projects on BNB Smart Chain usually keep gameplay off-chain and settle only the results
on-chain. The reward contract is where those two worlds meet, so it has to decide whom to trust
and how much it is willing to pay.

Concepts used in this challenge:

- **Role-based access control**: different callers have different rights. Here: owner (settings), reporters (credit points), players (claim).
- **Trusted reporter (oracle)**: an address that brings off-chain facts on-chain. The contract cannot verify a match, so it limits who may report and how much damage a bad report can do.
- **Replay protection**: store a flag for every accepted result, keyed by something unique such as (`matchId`, `player`).
- **Rate limiting**: a daily cap bounds how fast rewards leave the contract. Keying a counter by `block.timestamp / 1 days` gives a counter that resets itself.
- **Pull payments**: points are only recorded when reported; the player pulls the tokens with `claim()`. The server never has to send tokens and one failing player cannot block the others.
- **Checks, effects, interactions**: validate, update storage, then call the token. This order makes a re-entering token harmless.

Day numbers:

| `block.timestamp` | `currentDay()` |
| --- | --- |
| `86_400_000` (start of day 1000) | 1000 |
| `86_400_000 + 86_399` (last second) | 1000 |
| `86_486_400` | 1001 |

Further reading:

- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity time units (`1 days == 86400`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#time-units
- Solidity security considerations (reentrancy): https://docs.soliditylang.org/en/latest/security-considerations.html
