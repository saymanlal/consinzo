# Pool Burns and Price Manipulation (BNB Chain / Solidity)

Many BNB Chain tokens add "deflation" features that burn tokens from their own liquidity pool. If
such a function is public or unlimited, it becomes a price-setting tool for attackers.

## How a pool sets the price

A constant product pool (PancakeSwap v2 style) stores two reserves and keeps their product from
decreasing during swaps:

```text
price(token in BNB) = reserveBnb / reserveToken
bnbOut              = tokensIn * reserveBnb / (reserveToken + tokensIn)     (fee ignored)
```

Normally reserves change only through swaps and liquidity changes, which the pool controls. But
the token contract owns the ledger of token balances. If it lowers the pool's balance and calls
`sync()`, the pool adopts the smaller number without receiving anything in return.

| Pool before | Burn | Pool after | Price of 1 token |
| --- | --- | --- | --- |
| 1,000,000 PBT / 1,000 BNB | none | 1,000,000 / 1,000 | 0.001 BNB |
| 1,000,000 PBT / 1,000 BNB | 1% | 990,000 / 1,000 | 0.00101 BNB |
| 1,000,000 PBT / 1,000 BNB | 99.9999% | 1 / 1,000 | 1,000 BNB |

## Defences

- **Access control**: only a trusted account may trigger the burn.
- **Per-call cap in basis points**: bound the price change of one call.
- **Cooldown**: bound the price change per unit of time, so the cap cannot be bypassed by repeating the call.
- **Never let users choose an amount to remove from someone else's balance**, least of all a pool's.

## Review checklist for token contracts

- Does any function change `balanceOf[pair]` other than through a normal transfer?
- Who can call it, how much can it move and how often?
- Does it call `sync()` or `skim()` on the pair?
- Could the same effect be reached inside the transfer hook (for example a "burn on sell" that takes the fee from the pool instead of the seller)?

Further reading:

- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity security considerations: https://docs.soliditylang.org/en/latest/security-considerations.html
- Solidity function modifiers (a common way to write owner checks): https://docs.soliditylang.org/en/v0.8.28/contracts.html#function-modifiers
