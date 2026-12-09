# Solution walkthrough: Valid Parentheses

**Language:** TypeScript

Write `isValid(text)`. `text` contains only the characters `( ) [ ] { }`. Return true when every opening bracket is closed by the same kind of bracket, in the correct order. An empty text is valid.

## Approach

1. Push every opening bracket onto a stack.
2. For a closing bracket, the top of the stack must be its matching opener. At the end the stack must be empty.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
