# NEAR: Build a Simple Calculator With Functions

Implement `SimpleCalculator` in `src/SimpleCalculator.ts` with integer arithmetic methods:

1. `add(a: number, b: number): number`
2. `sub(a: number, b: number): number` — throws via `assert(b <= a, "Underflow")` when `b > a`.
3. `mul(a: number, b: number): number`
4. `div(a: number, b: number): number` — throws via `assert(b !== 0, "DivisionByZero")` when `b === 0`, and returns `Math.trunc(a / b)`.
