# Community Voting Weighted by Locked Tokens

Many BNB Chain projects let their community decide things by vote, such as which token to list next or how to spend a treasury. The fair rule is simple: the more tokens you put on the line, the more your vote counts. In this challenge you build that voting contract. Members lock tokens into it, create proposals, vote, and read the result when time is up.

## What you will build

A contract called `StakeVote`. A member locks tokens to get voting power. A member with enough locked tokens can open a proposal. Everyone with locked tokens votes yes or no once. When the voting time ends, anyone can ask whether the proposal passed. Tokens used in a running vote cannot be taken out until that vote ends.

## What you need to know

- **BEP-20 token**: the standard token format on BNB Smart Chain. It has `transfer`, `transferFrom` and `balanceOf`.
- **Lock**: move tokens from your wallet into the contract. The contract keeps track of how many are yours.
- **Voting power**: how much one vote counts. Here it equals the tokens you have locked when you vote.
- **Proposal**: a written idea the community votes on. It gets a number called its id.
- **Proposal threshold**: the smallest locked amount you need to open a proposal.
- **Voting period**: how many seconds a proposal stays open for votes.
- **Quorum**: the smallest total of yes plus no votes for a result to count.
- **`block.timestamp`**: the current time on the chain, in seconds.
- **Revert**: cancel a call with an error. Nothing it changed is kept.

## Your task

1. Open `src/StakeVote.sol`.
2. In `lockTokens`, reject zero, pull the tokens with `transferFrom`, and add them to `lockedBalance`.
3. In `propose`, require at least `proposalThreshold` locked. Save the proposal with an end time of now plus `votingPeriod`. Return its id, starting from 0.
4. In `vote`, check that the proposal exists, is still open and that the caller has not voted. Add the caller's locked balance to yes or no.
5. Still in `vote`, push `lockedUntil` for the caller out to the proposal's end time if that is later.
6. In `unlockTokens`, reject zero or too much. Revert while `block.timestamp` is before `lockedUntil`. Otherwise send the tokens back.
7. In `state`, return `Active`, `Succeeded` or `Defeated` as described below.

## Example

Quorum is 500 tokens and the voting period is 3 days.

| Step | What happens |
| --- | --- |
| Alice locks 400, Bob locks 150 | Alice has 400 voting power, Bob 150 |
| Alice proposes "List a new pair" | Proposal 0 opens for 3 days |
| Alice votes yes, Bob votes no | Yes 400, No 150 |
| Alice tries to unlock | Reverts: her vote is still running |
| 3 days pass | `state(0)` is `Succeeded`: 400 > 150 and 550 ≥ 500 |
| Alice unlocks 400 | Works, the vote is over |

## Rules

- One address votes at most once on each proposal.
- A vote counts the locked balance at the moment of voting. Locking more later does not change it.
- Votes are only accepted while `block.timestamp` is before the end time.
- A proposal succeeds only if yes is strictly more than no and yes plus no reaches quorum.
- A tie is not a win.
- Tokens cannot be unlocked while their owner has a vote on a proposal that is still open.

## For coders

```solidity
function lockTokens(uint256 amount) external;
function unlockTokens(uint256 amount) external;
function propose(string calldata description) external returns (uint256 id);
function vote(uint256 id, bool support) external;
function state(uint256 id) external view returns (ProposalState); // Active, Defeated, Succeeded
function getVotes(uint256 id) external view returns (uint256 forVotes, uint256 againstVotes);
```

- Constructor: `(address token, uint256 proposalThreshold, uint256 quorum, uint256 votingPeriod)`.
- Ids start at 0 and come from `proposalCount++`.
- A proposal is open while `block.timestamp < endTime`. `state` returns `Active` in that window.
- `vote` reverts for an unknown id, after the end, on a second vote, or with zero locked balance.
- `state` reverts for an unknown id.
- `unlockTokens` reverts for zero, more than the locked balance, or `block.timestamp < lockedUntil[msg.sender]`.
- Why the lock matters: without it a member votes, moves the tokens to a second wallet, locks them again and votes a second time with the same tokens.
- Update `lockedBalance` before calling `transfer` in `unlockTokens`.
