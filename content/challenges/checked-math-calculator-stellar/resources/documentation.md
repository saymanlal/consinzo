# Checked Arithmetic Reference

## Why plain operators are risky

A `u32` holds values from 0 to 4,294,967,295. What `a + b` does on overflow depends on build settings: it either panics or wraps around. Code that must be correct should not depend on a build flag.

## The checked methods

| Method | Returns `None` when |
| --- | --- |
| `a.checked_add(b)` | `a + b` is larger than `u32::MAX` |
| `a.checked_sub(b)` | `b` is larger than `a` |
| `a.checked_mul(b)` | `a * b` is larger than `u32::MAX` |

On success each returns `Some(result)`.

## Turning `None` into a panic

```rust
let total = a.checked_add(b).expect("overflow");
```

`expect` returns the value inside `Some`, or panics with the given message. When a Soroban contract panics the whole call fails and no state is changed.

## Methods to avoid here

- `wrapping_add`, `wrapping_sub`, `wrapping_mul`: always wrap around.
- `saturating_add`, `saturating_sub`, `saturating_mul`: clamp to the smallest or largest value.

Both families return a number that is not the true result.

## Further reading

- https://doc.rust-lang.org/std/primitive.u32.html
- https://developers.stellar.org/docs/build/smart-contracts/getting-started/hello-world
