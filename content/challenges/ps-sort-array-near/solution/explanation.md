# Solution walkthrough: Sort an Array

**Language:** TypeScript

Write `sort(nums)`. It returns the numbers of `nums` ordered from smallest to largest. Repeated values stay repeated.

## Approach

1. Bubble sort: walk the array and swap neighbours that are in the wrong order.
2. Repeat the walk until a full pass makes no swap (at most length - 1 passes).

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
