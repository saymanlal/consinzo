# Solution walkthrough: Factorial

**Language:** TypeScript

Write `factorial(n)`. It returns `1 * 2 * ... * n`. By definition `factorial(0)` is `1`.

## Approach

1. Start the result at 1, not 0.
2. Multiply the result by every number from 2 to n.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
