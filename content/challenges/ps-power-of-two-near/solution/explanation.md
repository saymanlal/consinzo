# Solution walkthrough: Power of Two

**Language:** TypeScript

Write `isPowerOfTwo(n)`. Return true when `n` equals 2 multiplied by itself some number of times: `1, 2, 4, 8, ...`. `0` is not a power of two.

## Approach

1. Keep dividing by 2 while the number is even. A power of two ends at exactly 1.
2. Remember that 0 would loop forever or give the wrong answer: handle it first.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
