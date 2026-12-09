# Solution walkthrough: Binary Search

**Language:** TypeScript

Write `search(nums, target)`. `nums` is sorted from smallest to largest with no repeats. Return the index of `target`, or `-1` when it is not in the array.

## Approach

1. Keep a range [lo, hi). Look at the middle element.
2. If the middle is too small, move lo past it. If it is too big, move hi to it. Stop when the range is empty.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
