# First Smart Contract: Hello Greeting (BNB Chain)

Your first Solidity contract—think of it like a tiny Web2 `GET /greeting` and `POST /greeting` API stored permanently on BNB Smart Chain.

## Objective
Complete `src/HelloGreeting.sol`:
1. Store `greeting` (initialized to `"Hello, Web3!"` in the constructor).
2. Implement `setGreeting(string calldata newGreeting)` so it reverts if `newGreeting` is empty (`bytes(newGreeting).length == 0`) and otherwise updates `greeting`.
3. Implement `getGreeting()` to return the current `greeting`.
