# Program Derived Addresses in Anchor: Quick Reference

A program derived address (PDA) is calculated from a list of seeds and the program id. The same seeds always give the same address.

## Creating an account at a PDA

```rust
#[account(
    init,
    payer = payer,
    space = 8 + 32,
    seeds = [b"some-word", payer.key().as_ref()],
    bump
)]
pub data: Account<'info, Data>,
```

- `seeds` is a list of byte slices. `b"text"` is a byte string. `key().as_ref()` turns a public key into bytes.
- A bare `bump` tells Anchor to find the canonical bump. After validation it is available as `ctx.bumps.<field_name>`.

## Using an existing PDA

```rust
#[account(mut, seeds = [b"some-word", payer.key().as_ref()], bump = data.bump)]
pub data: Account<'info, Data>,
```

- `bump = data.bump` reuses the bump that was saved on the account. Anchor then checks that the address passed in matches the seeds.

## Why it protects the data

The signer's key is part of the seeds. A different signer produces a different address, so a caller can only ever reach the account that belongs to their own key.

## Official documentation

- Anchor, Program Derived Address: https://www.anchor-lang.com/docs/basics/pda
- Solana, Program Derived Address: https://solana.com/docs/core/pda
