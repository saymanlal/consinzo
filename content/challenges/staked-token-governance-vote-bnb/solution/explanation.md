# Solution: StakeVote

## 1. Locking

`lockTokens` rejects zero, pulls the tokens with `transferFrom` and requires it to return `true`. Only then does it add to `lockedBalance`. The contract now holds the tokens, so the same tokens cannot sit in another wallet at the same time.

## 2. Proposing

`propose` checks `lockedBalance[msg.sender] >= proposalThreshold`. This stops anyone with no stake from flooding the list with spam proposals. The id comes from `proposalCount++`, so ids start at 0 and never repeat. The end time is fixed at creation: `block.timestamp + votingPeriod`.

## 3. Voting

`vote` runs four checks:

- `id < proposalCount`: the proposal exists.
- `block.timestamp < endTime`: voting is still open. Late votes could change a result people already saw.
- `!hasVoted[id][msg.sender]`: one vote per address.
- `weight > 0`: an address with nothing locked has no power.

The weight is the locked balance at that moment. It is added to `forVotes` or `againstVotes` once and never recalculated, so locking more tokens afterwards changes nothing.

Finally the voter's `lockedUntil` moves out to this proposal's `endTime` if that is later. A voter on several proposals stays locked until the last one ends.

## 4. Unlocking

`unlockTokens` rejects zero and amounts above the locked balance. It then requires `block.timestamp >= lockedUntil[msg.sender]`. This is the security check. Without it a member could vote, unlock, move the tokens to a second wallet, lock again and vote a second time with the same tokens. The balance is reduced before `transfer` is called, following checks-effects-interactions.

## 5. Reading the result

`state` first checks the clock. Before `endTime` the answer is always `Active`. After it, a proposal is `Succeeded` only if `forVotes > againstVotes` (a tie is not a majority) and `forVotes + againstVotes >= quorum` (enough people took part). Everything else is `Defeated`.
