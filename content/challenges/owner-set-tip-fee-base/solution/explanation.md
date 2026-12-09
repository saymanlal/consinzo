# How the reference solution works

1. **Record the owner in the constructor.** The constructor runs once, during deployment, and `msg.sender` there is the deploying account. Saving it in `owner` gives the contract a fixed admin without any extra setup call. If this were left to a separate `init` function, the first stranger to call it could become the owner.

2. **Check the caller first in `setFeeBps`.** `if (msg.sender != owner) revert NotOwner();` is the access-control check. It comes before anything else so a stranger learns nothing about the value rules and cannot change state. `msg.sender` is used, not `tx.origin`, because `tx.origin` is the wallet that started the whole transaction; a malicious contract the owner interacts with could otherwise pass the check.

3. **Cap the fee.** `if (newFeeBps > MAX_FEE_BPS) revert FeeTooHigh();` protects users even from the owner: the app can never keep more than 5% of a tip. The comparison is `>`, so exactly 500 is allowed.

4. **Store the new value** only after both checks pass. A revert undoes everything, so a failed call leaves `feeBps` untouched.

5. **Compute the fee with basis points.** `feeFor` returns `(amount * feeBps) / 10000`. Multiplying first keeps precision: dividing first would turn most small fees into zero. Integer division rounds down, which favours the tipper by at most one wei. Solidity 0.8 checks the multiplication for overflow automatically.

6. **Custom errors** (`NotOwner()`, `FeeTooHigh()`) are cheaper than revert strings and let tests and front ends tell the two failures apart by their selectors.
