# Solution walkthrough: Valid Anagram

**Language:** TypeScript

Write `isAnagram(a, b)`. Both texts contain only lowercase letters `a` to `z`. Return true when `b` can be made by rearranging the letters of `a`.

## Approach

1. Different lengths can never be anagrams.
2. Count how often each of the 26 letters appears in `a`, subtract the letters of `b`, and check that every count ends at zero.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
