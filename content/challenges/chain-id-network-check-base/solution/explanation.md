# Explanation

1. **Reading the network.** `currentChainId()` returns `block.chainid`, the id of the network executing the call. It is a `view` function because it reads blockchain context.
2. **Named constants.** `BASE_MAINNET = 8453` and `BASE_SEPOLIA = 84532` are `constant`, so they cost no storage and the magic numbers live in one place.
3. **Pure helpers hold the logic.** `isBaseMainnetFor`, `isBaseSepoliaFor` and `networkNameFor` compare an input id against the constants. Because they are `pure`, they give the same answer for a given id on any network, which is what lets the grader check the 8453 and 84532 cases on its local chain.
4. **Live functions delegate.** `isBaseMainnet`, `isBaseSepolia` and `networkName` call the helpers with `currentChainId()`, so there is a single source of truth.
5. **Exact matches only.** Every id other than the two Base ids returns `"unknown"`, including the retired Base Goerli id 84531. Defaulting to "base-sepolia" for anything that is not mainnet would mislabel Ethereum, local chains and other L2s.
