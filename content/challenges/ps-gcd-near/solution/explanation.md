# Solution walkthrough: Greatest Common Divisor

**Language:** TypeScript

Write `gcd(a, b)`. It returns the largest whole number that divides both `a` and `b`. `gcd(a, 0)` is `a`.

## Approach

1. Euclid's method: while b is not 0, replace (a, b) with (b, a % b).
2. When b reaches 0, a is the answer.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
