# Explanation: Shop Price Tag

1. **Capture the owner.** The constructor stores `msg.sender` in `owner`. During deployment, `msg.sender` is the deployer, so the shop belongs to whoever created it.
2. **Owner check first (`onlyOwner`).** `if (msg.sender != owner) revert NotOwner();` stops everyone else before any other logic runs. Checking permission first means strangers learn nothing about which values would be accepted, and they always get the same error. `msg.sender` is used rather than `tx.origin`, because `tx.origin` can be abused by a malicious contract that a real owner happens to call.
3. **Value check.** `if (newPrice == 0) revert ZeroPrice();` blocks a price of zero, which would let buyers take the item for free, even by owner mistake.
4. **Write last.** `priceWei = newPrice;` runs only after both checks passed. Because a revert undoes the whole call, a refused attempt never changes the price.
5. **Custom errors.** `NotOwner()` and `ZeroPrice()` are cheaper than revert strings and give callers a precise, machine-readable reason. The tests match their exact selectors.
