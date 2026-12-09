# Solution walkthrough: Contains Duplicate

**Language:** TypeScript

Write `hasDuplicate(nums)`. Return true when at least one number appears two or more times in `nums`.

## Approach

1. Compare every element with each element after it.
2. Return true at the first equal pair. If no pair matches, return false.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
