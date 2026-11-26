# NEP-141 & NEP-145 Storage Registration Notes

- Unlike EVM ERC-20 where any address can hold a token slot for free, NEAR accounts pay storage staking costs for map entries. Receivers must explicitly opt in via `storageDeposit()`.
- State-mutating token transfers require `>= 1n` yoctoNEAR attached deposit (`assertOneYocto`).
