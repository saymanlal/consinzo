# Solution walkthrough: Count the Vowels

**Language:** TypeScript

Write `countVowels(text)`. Count how many characters are vowels: `a, e, i, o, u`, in lower or upper case.

## Approach

1. Look at each character in turn.
2. In Solidity convert the string with `bytes(text)` to read single characters. Compare each one with the ten vowel letters.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
