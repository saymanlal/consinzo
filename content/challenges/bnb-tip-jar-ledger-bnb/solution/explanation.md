# Explanation: BNB Tip Jar

1. **`payable` lets BNB in.** Only functions marked `payable` can receive native coin. Without it, any call that sends BNB reverts before your code runs.
2. **Reject empty tips.** `if (msg.value == 0) revert NoTip();` keeps the ledger meaningful. A zero-value call would cost the sender gas, record nothing useful, and could make someone look like a supporter without giving anything. The revert undoes the whole call.
3. **Add, never overwrite.** `tipsOf[msg.sender] += msg.value;` adds to the sender's running total, so repeated tips accumulate. `msg.sender` is the fan who sent the BNB, which is exactly who should get credit.
4. **Running total.** `totalTips += msg.value;` keeps a cheap aggregate, so nobody has to sum every fan to know the total.
5. **Real balance.** `jarBalance()` returns `address(this).balance`, the BNB the contract actually holds, rather than a copied number. Because the contract has no `receive()` or `fallback()`, BNB can only arrive through `tip()`, so this balance always equals `totalTips` in this challenge.
