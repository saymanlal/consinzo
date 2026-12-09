# Solution: Launchpad Sale with an Allowlist and Wallet Cap

## setAllowlisted

The function uses the `onlyOwner` modifier, so a random wallet cannot add itself to the list. It loops over the `calldata` array, writes `isAllowlisted[user] = allowed` and emits `AllowlistUpdated` for each entry. Passing `false` removes wallets with the same function.

## buy

All checks run before any state change:

1. `if (!isAllowlisted[msg.sender]) revert NotAllowlisted();` is the core rule of an allowlist sale.
2. `if (block.timestamp < startTime || block.timestamp >= endTime) revert SaleNotActive();` uses a half-open window. The sale owns every second from `startTime` up to (not including) `endTime`, and withdrawal owns `endTime` onwards, so there is no second where both are possible.
3. `if (msg.value == 0) revert ZeroContribution();` stops empty calls that would only emit noise.
4. `if (contributed[msg.sender] + msg.value > maxPerWallet) revert WalletCapExceeded();` checks the running total. Checking `msg.value` alone would let a whale split a large buy into many small ones.
5. `if (totalRaised + msg.value > hardCap) revert HardCapExceeded();` stops the sale raising more than the project asked for. Using `>` means filling a cap exactly is fine.

Then the contract updates `contributed`, `totalRaised` and `purchased[msg.sender] += msg.value * tokensPerBnb`. Both BNB and the token have 18 decimals, so multiplying wei by the whole-token price gives token units directly, with no rounding. Finally it emits `Purchased`.

## withdrawProceeds

`onlyOwner` stops anyone else from taking the money. `if (block.timestamp < endTime) revert SaleNotEnded();` stops the owner from pulling funds mid-sale, which protects buyers from a "rug" while the sale is live. The contract then sends `address(this).balance` with a low-level `call` and reverts with `TransferFailed` if it did not succeed, so BNB can never silently stay stuck while the event claims it was sent.
