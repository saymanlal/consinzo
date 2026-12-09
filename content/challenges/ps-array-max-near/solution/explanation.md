# Solution walkthrough: Largest Number in an Array

**Language:** TypeScript

Write `max(nums)`. It returns the largest number in `nums`. If `nums` is empty, fail with the error `EmptyArray`.

## Approach

1. Check for the empty array first.
2. Start with the first element as the best so far, then compare it with every other element.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
