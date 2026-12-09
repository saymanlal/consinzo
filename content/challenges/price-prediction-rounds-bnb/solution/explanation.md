# Solution: Up-or-Down Price Prediction Rounds

## _bet

Four checks, in order: the round exists (`startTimestamp != 0`), betting is still open (`block.timestamp < lockTimestamp`), the stake is large enough (`msg.value` is not zero and at least `minBet`), and the caller has not bet yet (`amount == 0`). Then the bet is stored and the stake is added to the matching side's total.

The zero check matters even when `minBet` is zero. A stored amount of zero is how the contract recognises "no bet", so a zero bet would be invisible and could be repeated.

## closeRound

The operator may settle only inside the window `lockTimestamp <= now <= lockTimestamp + BUFFER`. Before it the round is still open; after it the round counts as abandoned and belongs to the refund path, so closing must be impossible. Without that upper bound an operator could wait, watch refunds go out and then settle a round whose pool is already partly paid back.

After marking the round closed there are three outcomes:

- **Tie**: nothing is stored. `claim` sees `closePrice == lockPrice` and refunds stakes. No fee.
- **Winning side is empty**: nobody can claim, so the whole pool is added to `treasuryAmount`. Otherwise the BNB would be locked forever.
- **Normal**: `fee = total * treasuryFeeBps / 10_000`, `rewardBaseAmount = winning total`, `rewardAmount = total - fee`, `treasuryAmount += fee`.

Doing this once at settlement keeps `claim` cheap and guarantees every winner is paid from the same numbers.

## claim

1. `NoBet()` when the stored amount is zero, `AlreadyClaimed()` when the flag is set.
2. Payout:
   - closed and tied: `amount`;
   - closed otherwise: compare the bet's position with the winning side, revert with `NotWinner()` for the loser, else `amount * rewardAmount / rewardBaseAmount`;
   - not closed: `NotClaimable()` until `block.timestamp > lockTimestamp + BUFFER`, then `amount`.
3. `claimed = true`, then the low-level call, then the `TransferFailed()` check and the event.

Setting the flag before the call is the checks-effects-interactions pattern. A winner that is a contract can run code when it receives BNB. If it calls `claim` again, it now hits `AlreadyClaimed()` instead of being paid a second time from other players' money.

## Why the contract stays solvent

Each winner receives `floor(stake * rewardAmount / rewardBaseAmount)`. The stakes of all winners add up to `rewardBaseAmount`, so the payouts add up to at most `rewardAmount`. Together with the fee that is at most the pool. Rounding leaves a few wei of dust in the contract, never a shortfall.

## Common wrong turns

- `amount / rewardBaseAmount * rewardAmount` rounds to zero for most stakes.
- Using `<=` for the bet deadline allows a bet in the same second the operator can already close the round.
- Taking the fee on a tie makes a "refund" smaller than the stake.
- Forgetting the abandoned-round path leaves players dependent on the operator forever.
