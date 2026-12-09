# Safe Calculator with Checked Maths

Computers store numbers in a fixed amount of space. When a result is too big or drops below zero, it can wrap around to a completely wrong value. In a contract that handles money this is a serious bug. In this challenge you write a small calculator that refuses to give a wrong answer.

## What you will build

A contract with three functions: `add`, `sub` and `mul`. Each returns the correct result, or stops with a clear message when the result does not fit.

## What you need to know

- **Soroban**: the smart contract platform of the Stellar blockchain. Contracts are written in Rust.
- **`u32`**: a whole number from 0 to 4,294,967,295. It cannot be negative.
- **Overflow**: a result above the largest value. Example: 4,294,967,295 + 1.
- **Underflow**: a result below zero for a type that has no negative numbers. Example: 0 - 1.
- **Wrapping**: silently jumping to the other end of the range. With wrapping, 0 - 1 becomes 4,294,967,295.
- **Checked maths**: methods such as `checked_add` that report failure instead of wrapping.
- **Panic**: stopping the contract call with an error. Nothing is changed when a call panics.
- **Stateless**: a contract that stores nothing. This calculator only computes and returns.

## Your task

1. Open `src/lib.rs`.
2. In `add`, compute `a + b` with `checked_add`.
3. In `sub`, compute `a - b` with `checked_sub`.
4. In `mul`, compute `a * b` with `checked_mul`.
5. In each function, panic with a clear message when the checked method reports failure. `expect("overflow")` does this.
6. Delete every `todo!()` line.

## Example

| Call | Result |
| --- | --- |
| `add(2, 3)` | `5` |
| `sub(7, 4)` | `3` |
| `mul(6, 7)` | `42` |
| `add(4294967295, 1)` | panics with your message |
| `sub(0, 1)` | panics with your message |

## Rules

- Use `checked_add`, `checked_sub` and `checked_mul`.
- Do not use the plain `+`, `-` or `*` operators on `a` and `b`.
- Do not use any `wrapping_` or `saturating_` method.
- A failed calculation must panic. It must not return 0 or any other stand-in value.
- Keep the function names and parameters as they are.

## For coders

```rust
pub fn add(a: u32, b: u32) -> u32
pub fn sub(a: u32, b: u32) -> u32
pub fn mul(a: u32, b: u32) -> u32
```

- Each checked method returns `Option<u32>`: `Some(result)` on success and `None` on overflow or underflow.
- `.expect("message")` unwraps `Some` and panics with the message on `None`.
- Edge cases: `add(u32::MAX, 1)`, `sub(0, 1)` and `mul(65536, 65536)` must all panic. `sub(5, 5)` returns 0 and `mul(0, u32::MAX)` returns 0.
- These functions take no `Env` because they touch no storage. Soroban allows that.
- The tests read your source code. They do not run it.
