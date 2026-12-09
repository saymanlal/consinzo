# Multi-Pool Yield Farm (BNB Chain / Solidity)

A yield farm pays reward tokens to users who stake pool (LP) tokens. The "MasterChef" design used
by most BNB Chain DEX farms supports many pools and unlimited stakers with constant gas per action.

Concepts used in this challenge:

- **Reward per share accumulator**: instead of paying each user each block, the pool tracks how much one staked token has earned in total. Updating it costs the same whether there are 2 stakers or 2 million.
- **Reward debt**: a per-user offset. `pending = amount * accRewardPerShare / PRECISION - rewardDebt`. It is reset whenever the stake changes or a reward is paid.
- **Allocation points**: weights that split one emission stream across pools. `poolReward = blocks * rewardPerBlock * allocPoint / totalAllocPoint`.
- **Mass update**: before any weight changes, every pool is updated so past blocks keep the old split.
- **Fixed-point maths**: Solidity only has integers. Multiply by a large constant (`1e12`) before dividing and divide it out at the end to keep small values from rounding to zero.
- **`block.number`**: BNB Smart Chain produces blocks every few seconds, so per-block rewards behave like a steady stream.
- **Emergency withdraw**: an exit that skips reward payments, so a bug or an empty reward balance can never lock user funds.

Worked example (`rewardPerBlock = 10`, one pool):

| Block | Action | totalStaked | accRewardPerShare (unscaled) |
| --- | --- | --- | --- |
| 100 | Alice deposits 100 | 100 | 0 |
| 110 | Bob deposits 300 | 400 | 0 + 100/100 = 1.0 |
| 120 | anyone updates | 400 | 1.0 + 100/400 = 1.25 |

Alice: `100 * 1.25 - 0 = 125`. Bob: `300 * 1.25 - 300 * 1.0 = 75`.

Further reading:

- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
- Solidity block and transaction properties: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#block-and-transaction-properties
- Solidity security considerations: https://docs.soliditylang.org/en/latest/security-considerations.html
