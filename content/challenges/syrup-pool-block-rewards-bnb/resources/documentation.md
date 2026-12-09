# Syrup Pools and Per-Block Rewards (BNB Chain / Solidity)

Concepts used in this challenge:

- BEP-20 `approve` + `transferFrom`: the user first approves the pool, then `deposit` pulls the tokens in. `transfer` sends stakes and rewards back out.
- Per-block emission: `rewardPerBlock` tokens are released for each block in `(startBlock, endBlock]`, so the total budget is `rewardPerBlock * (endBlock - startBlock)`.
- Accumulated reward per share: one global counter, `accRewardPerShare`, records how much a single staked token has earned since the start. It grows by `reward * PRECISION / totalStaked` on each update. This is the MasterChef pattern used by most yield farms.
- Reward debt: each user stores `amount * accRewardPerShare / PRECISION` at their last interaction. Pending rewards are the current value of that expression minus the stored one.
- Fixed-point scaling: `PRECISION = 1e12` stops `reward / totalStaked` from rounding to zero. Results are divided by `PRECISION` before being paid.
- Lazy updates: nothing happens between transactions. The pool catches up on all passed blocks at the start of every `deposit` or `withdraw`, and `pendingReward` simulates the same catch-up in memory.
- Emergency exit: a withdrawal path with no reward logic, so users can always recover their stake even if the reward token misbehaves or the pool runs out of rewards.

Design notes:

- The staked token and the reward token must differ. If they were the same contract, reward funds and user stakes would sit in one balance and could be paid out against each other. This pool also tracks `totalStaked` itself instead of reading its token balance, so tokens sent to it directly cannot distort the rewards.
- Fee-on-transfer or rebasing tokens need extra care in a pool like this, because the amount received can differ from the amount requested.
- Block times can change with network upgrades. A pool that pays per block pays faster when blocks get faster.

Further reading:

- BEP-20 specification: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity block properties: https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#block-and-transaction-properties
- Solidity interfaces: https://docs.soliditylang.org/en/v0.8.28/contracts.html#interfaces
