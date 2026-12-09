# Solution walkthrough: Missing Number

**Language:** TypeScript

Write `missingNumber(nums)`. `nums` holds `n` different numbers taken from `0, 1, ..., n`. Exactly one number of that range is missing. Return it.

## Approach

1. The numbers 0..n add up to n * (n + 1) / 2.
2. Subtract the sum of the array from that total. What is left is the missing number.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
