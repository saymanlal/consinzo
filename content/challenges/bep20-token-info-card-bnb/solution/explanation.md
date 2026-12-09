# Explanation: Token Info Card

1. **Save the deployer once.** In the constructor, `msg.sender` is the account that sent the deployment. Storing it in `_owner` freezes that value. Later, `msg.sender` changes with every call, so the constructor is the only place to capture the deployer.
2. **Return stored values.** `name()`, `symbol()` and `totalSupply()` simply return the private variables the constructor filled in. They are `view` because they read storage but change nothing.
3. **Decimals as a constant.** BEP-20 expects `decimals()` to return `uint8`. The value never changes, so the function is `pure` and returns `18` directly. No storage slot is spent on it.
4. **getOwner returns `_owner`, not `msg.sender`.** Returning `msg.sender` would make every caller look like the owner. The tests call `getOwner()` from a stranger and deploy from a different account to catch exactly that.

Why it matters: wallets, explorers and launchpads read these functions to show and trust a token. A wrong owner or wrong decimals makes balances display incorrectly or misleads users about who controls the contract.
