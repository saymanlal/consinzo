# Solution walkthrough: Sum of Digits

**Language:** TypeScript

Write `digitSum(n)`. It returns the sum of the decimal digits of `n`.

## Approach

1. `n % 10` is the last digit.
2. `n / 10` (whole-number division) removes the last digit. Repeat until n is 0.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
