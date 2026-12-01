# Build a Simple Calculator With Functions

Functions take **parameters**, perform work, and **return** a result. A `pure` function in Solidity neither reads nor modifies contract storage.

## What You Will Build

Implement `SimpleCalculator` in `src/SimpleCalculator.sol`:

1. `add(uint256 a, uint256 b) external pure returns (uint256)`
2. `sub(uint256 a, uint256 b) external pure returns (uint256)` — reverts with `Underflow(a, b)` if `b > a`.
3. `mul(uint256 a, uint256 b) external pure returns (uint256)`
4. `div(uint256 a, uint256 b) external pure returns (uint256)` — reverts with `DivisionByZero()` if `b == 0`.
