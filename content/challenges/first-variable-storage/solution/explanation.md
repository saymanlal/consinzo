# Solution Explanation: Store and Update Your First Variable

`storedValue` is a `private` state variable stored in EVM slot 0. The constructor initializes it once at deployment, `getNumber()` reads it in a `view` call without spending gas off-chain, and `setNumber()` / `clear()` update storage and emit `NumberUpdated` so indexers can track state changes.
