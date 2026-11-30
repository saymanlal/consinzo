# First Smart Contract: Hello Greeting (Stellar Soroban)

Soroban contracts on Stellar use Rust with `#[contract]` and `#[contractimpl]`, storing key-value state much like a Web2 Redis cache.

## Objective
Complete `src/lib.rs`:
1. In `set_greeting(env: Env, message: String)`, reject empty strings (`assert!(!message.is_empty(), "empty greeting");`) and store `message` via `env.storage().instance().set(&GREETING_KEY, &message)`.
2. In `get_greeting(env: Env) -> String`, return the stored greeting or `String::from_str(&env, "Hello, Stellar!")` if unset.
3. Remove all `todo!()` placeholders.
