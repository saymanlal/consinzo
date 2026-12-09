# Solution walkthrough: Is It a Prime Number?

**Language:** TypeScript

Write `isPrime(n)`. A prime is a whole number greater than 1 that only 1 and itself divide. `0` and `1` are not prime.

## Approach

1. Handle numbers below 2 first.
2. You only need to try divisors while `d * d <= n`. If none divides n, it is prime.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
