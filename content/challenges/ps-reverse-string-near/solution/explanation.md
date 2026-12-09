# Solution walkthrough: Reverse a String

**Language:** TypeScript

Write `reverse(text)`. It returns the characters of `text` in the opposite order. Tests use plain English letters, digits and spaces.

## Approach

1. The character at index i goes to index length - 1 - i.
2. In Solidity work on `bytes(text)` and build a new `bytes` value of the same length, then convert it back with `string(...)`.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
