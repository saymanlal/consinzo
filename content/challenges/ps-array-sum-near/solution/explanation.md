# Solution walkthrough: Sum of an Array

**Language:** TypeScript

Write `sum(nums)`. It returns the total of all numbers in `nums`. An empty array has the sum `0`.

## Approach

1. Start a running total at 0.
2. Visit every index from 0 to length - 1 and add the element to the total.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
