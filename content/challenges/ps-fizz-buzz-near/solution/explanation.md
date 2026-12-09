# Solution walkthrough: FizzBuzz

**Language:** TypeScript

Write `fizzBuzz(n)`. Return `"FizzBuzz"` when `n` is divisible by both 3 and 5, `"Fizz"` when only by 3, `"Buzz"` when only by 5. Otherwise return `n` itself as text, for example `"7"`.

## Approach

1. Check the both-3-and-5 case first, or it will be caught by the 3 case.
2. To turn a number into text, peel off its last digit with `% 10` and `/ 10` until nothing is left.

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
