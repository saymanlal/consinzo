# Solution walkthrough: Two Sum

**Language:** TypeScript

Write `twoSum(nums, target)`. Return the two indices `i` and `j` (with `i < j`) where `nums[i] + nums[j]` equals `target`. Every test has exactly one answer, except the ones that expect the error `NoSolution` when no pair exists.

## Approach

1. Try every pair: an outer loop for i and an inner loop for j starting at i + 1.
2. Return as soon as the pair adds up to the target. If the loops finish, fail with NoSolution.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
