# Solution: Launchpad Token Sale with the Overflow Method

## 1. `deposit`: record the commitment

```solidity
if (block.timestamp < startTime) revert SaleNotStarted();
if (block.timestamp >= endTime) revert SaleEnded();
if (msg.value == 0) revert ZeroAmount();
committed[msg.sender] += msg.value;
totalCommitted += msg.value;
```

The window is `startTime <= now < endTime`. The end is exclusive so that "deposits are open" and
"claims are open" can never be true in the same block. If they could, a buyer could deposit after
others have claimed and change the allocation they were paid with.

## 2. `allocationOf`: one formula per case

```solidity
if (total <= raiseTarget) {
    tokens = (amount * tokensForSale) / raiseTarget;
} else {
    tokens = (amount * tokensForSale) / total;
    refund = (amount * (total - raiseTarget)) / total;
}
```

Below the target the price is fixed: `tokensForSale / raiseTarget` tokens per BNB. Above the
target the buyer's share of all commitments decides the share of the tokens, and the same share of
the overflow is returned.

Multiplication comes before division. `amount / total * tokensForSale` would round the share down
to 0 for almost every buyer.

## 3. Rounding decides who can be paid

Both results are rounded down, which means in favour of the contract:

- All token amounts together are at most `tokensForSale`.
- All refunds together are at most `total - raiseTarget`.

So after the owner takes exactly `raiseTarget`, the contract still holds enough BNB for every
refund. A tempting alternative is `used = amount * raiseTarget / total` and
`refund = amount - used`. That rounds `used` down and therefore the refund up. With three buyers
the refunds can add up to 2 wei more than the overflow, and the last claim fails. The amount is
tiny, the effect is a locked claim.

## 4. `claim`: checks, effects, interactions

```solidity
if (block.timestamp < endTime) revert SaleNotEnded();
if (committed[msg.sender] == 0) revert NothingToClaim();
if (claimed[msg.sender]) revert AlreadyClaimed();
claimed[msg.sender] = true;

(uint256 tokens, uint256 refund) = allocationOf(msg.sender);
if (tokens > 0 && !saleToken.transfer(msg.sender, tokens)) revert TransferFailed();
if (refund > 0) {
    (bool ok, ) = msg.sender.call{value: refund}("");
    if (!ok) revert TransferFailed();
}
```

The BNB refund is sent with `call`, which runs the receiver's code. A buyer contract can call
`claim` again from its `receive` function. Because `claimed` is already true at that point, the
second call reverts with `AlreadyClaimed()`. If the flag were set after the transfers, the buyer
could collect its allocation again and again until the contract is empty.

`committed` is not reset. The formulas need every buyer's commitment and `totalCommitted` to stay
the same for all later claims.

If the refund cannot be delivered, the whole call reverts. The token transfer and the `claimed`
flag are rolled back with it.

## 5. `withdrawRaised`: only what was earned

```solidity
uint256 bnbAmount = total < raiseTarget ? total : raiseTarget;
uint256 unsoldTokens = tokensForSale - (bnbAmount * tokensForSale) / raiseTarget;
```

The owner never receives `address(this).balance`. That balance includes the buyers' refunds. The
owner receives the BNB that actually bought tokens, capped at the target. In an undersubscribed
sale part of the tokens was not sold and goes back to the owner. In an oversubscribed sale
`bnbAmount` equals `raiseTarget` and `unsoldTokens` is 0.

`raisedWithdrawn` is set before the transfers for the same reason as `claimed`.
