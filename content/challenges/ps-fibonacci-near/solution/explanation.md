# Solution walkthrough: Fibonacci Number

**Language:** TypeScript

Write `fib(n)`. The sequence starts `0, 1` and every later number is the sum of the two before it: `0, 1, 1, 2, 3, 5, 8, ...`. `fib(0)` is `0` and `fib(1)` is `1`.

## Approach

1. Keep two variables: the previous number and the current one.
2. On each step the new current is previous + current, and the old current becomes the previous.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
