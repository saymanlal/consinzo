# Reflection Tokens (BNB Chain / Solidity)

Concepts used in this challenge:

- The BEP-20 interface (`totalSupply`, `balanceOf`, `transfer`, `approve`, `allowance`, `transferFrom`, and the `Transfer` / `Approval` events). It matches ERC-20 on Ethereum.
- Rebasing by rate: holders store a share (`_rOwned`) and the visible balance is `share / rate`. Changing the rate changes every balance at once, in constant gas.
- The rate is `reflected supply / token supply`. A fee removes reflected supply while the token supply stays fixed, so the rate falls and each share buys more tokens.
- Excluded accounts keep a plain balance (`_tOwned`). Their two balances are subtracted from both supplies before the rate is computed, so the fee is split among earning accounts only.
- Integer division rounds down. Balances computed from shares can be a few wei below the exact value, so tests compare with a small tolerance.
- Bounded loops: the excluded list is read on every transfer, so it has a hard cap.

Integration notes:

- A reflection token is also a fee-on-transfer token. A contract that receives it must measure its own balance change instead of trusting the `amount` argument.
- Liquidity pools should be excluded. An AMM pair tracks its own reserves, and a balance that grows by itself breaks that bookkeeping.
- `Transfer` events show the amount received, not the reflections. Indexers that rebuild balances from events alone will drift from `balanceOf`.

Further reading:

- BEP-20 specification: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity integer arithmetic: https://docs.soliditylang.org/en/v0.8.28/types.html#integers
- Solidity custom errors: https://docs.soliditylang.org/en/v0.8.28/contracts.html#errors-and-the-revert-statement
