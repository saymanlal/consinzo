# Solution walkthrough: Reverse an Array

**Language:** TypeScript

Write `reverse(nums)`. It returns a new array with the same numbers in reverse order.

## Approach

1. The element at index i goes to index length - 1 - i.
2. Create the result array with the same length first.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
