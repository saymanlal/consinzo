# Locked-Token Voting on BNB Smart Chain

## Voting power from locked tokens

Counting a wallet's token balance at vote time is unsafe. The same tokens can be sent to another wallet and vote again. Locking the tokens inside the voting contract solves part of this: the contract holds them, so they cannot be in two wallets at once.

## The vote-move-vote problem

Locking alone is not enough if a member can unlock right after voting. They could vote, unlock, send the tokens to a second wallet, lock again and vote a second time. `StakeVote` blocks this with `lockedUntil`: each vote pushes the voter's unlock time to the end of that proposal.

## Outcome rules

| Time | Votes | Result |
| --- | --- | --- |
| before `endTime` | any | Active |
| at or after `endTime` | for > against and for + against ≥ quorum | Succeeded |
| at or after `endTime` | anything else | Defeated |

## Pulling BEP-20 tokens

A contract can only take tokens that the owner approved first. The user calls `token.approve(stakeVote, amount)`, then `stakeVote.lockTokens(amount)`, which calls `token.transferFrom(user, address(this), amount)`.

## References

- Solidity by Example (Voting): https://docs.soliditylang.org/en/v0.8.28/solidity-by-example.html
- BNB Smart Chain developer docs: https://docs.bnbchain.org/bnb-smart-chain/developers/deploy/remix/
