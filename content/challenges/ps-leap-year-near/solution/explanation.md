# Solution walkthrough: Leap Year

**Language:** TypeScript

Write `isLeapYear(year)`. A year is a leap year when it is divisible by 4, except years divisible by 100, which are leap years only when also divisible by 400.

## Approach

1. Check the 400 rule first, then the 100 rule, then the 4 rule.
2. In one line: divisible by 4 and (not divisible by 100 or divisible by 400).

## Edge cases the hidden tests check

The hidden suite repeats the idea of the public examples on inputs that often break a first attempt: empty input, a single element, zero, repeated values and larger numbers.
