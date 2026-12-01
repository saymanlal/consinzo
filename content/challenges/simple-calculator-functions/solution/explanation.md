# Solution Explanation: Build a Simple Calculator With Functions

Each arithmetic method is marked `pure` because it neither reads nor writes contract storage. `sub` checks `b > a` and reverts with `Underflow(a, b)`, while `div` checks `b == 0` and reverts with `DivisionByZero()` so callers receive explicit custom errors rather than silent arithmetic panics.
