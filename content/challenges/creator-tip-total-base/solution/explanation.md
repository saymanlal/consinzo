# Explanation

1. **Accepting ETH.** `tip()` is marked `payable`, so callers can attach ETH. The amount arrives in `msg.value` and is added to the contract's balance automatically.
2. **Running total.** `totalTips += msg.value;` adds each tip on top of the previous ones. Using `=` would forget every earlier tip.
3. **Per-tipper total.** `tippedBy[msg.sender] += msg.value;` keys the record by the real caller, so a fan cannot credit or overwrite someone else's record.
4. **Real balance.** `balance()` returns `address(this).balance` instead of `totalTips`. ETH can reach a contract in ways that skip `tip()` (for example a forced transfer), so the true balance can be higher than the tracked total. Reporting the real figure keeps the app honest.
5. **Overflow.** Solidity 0.8 reverts on overflow, so no manual check is needed.
