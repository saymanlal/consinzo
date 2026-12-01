# NEAR: Store and Update Your First Variable

In a NEAR TypeScript contract, fields on the contract class represent persistent state stored on-chain across calls.

## What You Will Build

Implement `NumberBox` in `src/NumberBox.ts`:

1. `constructor(initialValue = 0)` — validates `initialValue` is a non-negative integer and stores it.
2. `getNumber(): number` — returns the stored value.
3. `setNumber(nextValue: number): number` — validates `nextValue` is a non-negative integer, updates state, and returns it.
4. `clear(): number` — resets `storedValue` to `0` and returns `0`.
