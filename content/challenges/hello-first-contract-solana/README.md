# First Smart Contract: Hello Greeting (Solana Rust)

Think of this like your first Web2 backend endpoint (`POST /greeting` and `GET /greeting`), except your state lives in a Solana account!

## Objective
Complete `src/lib.rs` using Anchor Rust:
1. In `initialize(ctx, message)`, store `message` in `ctx.accounts.greeting_account.message`.
2. In `set_greeting(ctx, message)`, validate that `message` is not empty using `require!`, then update `ctx.accounts.greeting_account.message`.
3. Remove all `todo!()` placeholders.
