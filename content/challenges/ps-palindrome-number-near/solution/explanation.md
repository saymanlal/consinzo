# Solution walkthrough: Palindrome Number

**Language:** TypeScript

Write `isPalindrome(n)`. A number is a palindrome when its digits read the same forwards and backwards, like `121`.

## Approach

1. Build the reversed number: take the last digit with `% 10`, then drop it with `/ 10`.
2. Compare the reversed number with the original.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
