# Store and Update Your First Variable

A **state variable** is data that lives permanently inside a contract's storage. Unlike a local variable inside a function—which disappears as soon as the function finishes—a state variable persists across transactions.

## What You Will Build

Implement `NumberBox` in `src/NumberBox.sol`:

1. `constructor(uint256 initialValue)` — stores `initialValue` in `storedValue`.
2. `getNumber() external view returns (uint256)` — returns the current `storedValue`.
3. `setNumber(uint256 nextValue) external` — updates `storedValue` to `nextValue` and emits `NumberUpdated(nextValue)`.
4. `clear() external` — resets `storedValue` to `0` and emits `NumberUpdated(0)`.
