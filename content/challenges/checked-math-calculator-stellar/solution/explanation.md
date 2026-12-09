# Solution: Safe Calculator with Checked Maths

## Approach

Each function is one line with the same two-part shape: do the checked operation, then turn a failure into a panic.

```rust
pub fn add(a: u32, b: u32) -> u32 {
    a.checked_add(b).expect("overflow")
}

pub fn sub(a: u32, b: u32) -> u32 {
    a.checked_sub(b).expect("underflow")
}

pub fn mul(a: u32, b: u32) -> u32 {
    a.checked_mul(b).expect("overflow")
}
```

### Step 1: the checked operation

`a.checked_add(b)` returns `Option<u32>`. For `add(2, 3)` it is `Some(5)`. For `add(u32::MAX, 1)` the true sum needs more than 32 bits, so it is `None`. `checked_sub` returns `None` when `b > a`, which covers `sub(0, 1)`. `checked_mul` returns `None` when the product is too large.

### Step 2: stop on failure

`.expect("overflow")` returns the number inside `Some`. On `None` it panics with the message. A panic aborts the contract call, so the caller gets an error instead of a wrong number.

## Why each check exists

- **The checked method for each operation**: plain `+`, `-` and `*` only panic when the crate is built with overflow checks turned on. The checked methods behave the same way under every build setting.
- **No `wrapping_` or `saturating_` methods**: they always return a number, even when the true result does not fit. `0u32.wrapping_sub(1)` is 4,294,967,295, and `0u32.saturating_sub(1)` is 0. Both are wrong answers presented as right ones.
- **No `unwrap_or` fallback**: returning 0 on overflow is the same silent failure in a different form.
- **A non-empty message**: when a call fails, the message is what a developer sees. "overflow" says what went wrong.
- **Operand order in `sub`**: subtraction is not symmetric. `a.checked_sub(b)` gives 7 - 4 = 3. The reverse would fail for every call where `a > b`.
- **No storage**: a calculator has nothing to remember. Storage calls would add cost for no benefit.
