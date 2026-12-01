# Solution Explanation: NEAR Simple Calculator With Functions

Each method accepts two `number` parameters and returns a `number`. `sub` asserts `b <= a` before subtracting, and `div` asserts `b !== 0` and uses `Math.trunc(a / b)` so integer division matches on-chain unsigned integer semantics.
