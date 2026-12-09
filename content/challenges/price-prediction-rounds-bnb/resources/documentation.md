# Price Prediction Rounds (BNB Chain / Solidity)

Concepts used in this challenge:

- Payable functions and `msg.value`: a bet is BNB sent along with the call. The contract's balance is the sum of all open pools plus the unclaimed treasury fee.
- Parimutuel payout: all stakes go into one pool and winners share it in proportion to their stake, `stake * rewardAmount / rewardBaseAmount`. There is no fixed price for a bet; the payout depends on how much was bet on each side.
- Basis-point fees: `total * feeBps / 10_000`, multiplying before dividing. Integer division rounds down.
- Time windows with `block.timestamp`: betting is open while `block.timestamp < lockTimestamp`; the operator may settle while `lockTimestamp <= block.timestamp <= lockTimestamp + BUFFER`.
- Signed integers: prices are `int256`, matching common price-feed interfaces.
- Pull payments and checks-effects-interactions: each player withdraws their own prize, and the contract records the claim before it sends BNB, so a contract receiver cannot re-enter and be paid twice.
- Escape hatch: if the trusted operator disappears, players are not stuck. After the buffer an unclosed round refunds every stake.

Design notes:

- The operator is trusted to report honest prices. Production games read the price from an on-chain oracle instead, and check that the answer is fresh.
- Storing the round totals at settlement makes each claim a constant-gas calculation, no matter how many players took part.

Further reading:

- BNB Smart Chain developer guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
- Solidity units and global variables (`block.timestamp`, `msg.value`): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
