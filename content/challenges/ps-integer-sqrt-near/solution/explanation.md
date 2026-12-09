# Solution walkthrough: Whole-Number Square Root

**Language:** TypeScript

Write `sqrt(n)`. Return the largest whole number `r` where `r * r <= n`. Smart contracts have no decimals, so this rounded-down root is what on-chain math uses.

## Approach

1. The simple way: count r upwards while (r + 1) * (r + 1) <= n.
2. The fast way is a binary search for r between 0 and n.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
