# First Smart Contract: Hello Greeting (Aptos Move)

In Aptos Move, data is stored directly inside **resources** owned by an account—like a per-user row in a Web2 database.

## Objective
Complete `src/greeting.move`:
1. In `set_greeting(account: &signer, message: String)`, reject empty strings (`assert!(string::length(&message) > 0, E_EMPTY_MESSAGE);`).
2. If `exists<Greeting>(addr)`, borrow it mutably with `borrow_global_mut<Greeting>(addr)` and update `message`; otherwise call `move_to(account, Greeting { message })`.
3. Remove the `abort 0` placeholder.
