# Reference: contract events in Soroban

## Publishing an event

```rust
env.events().publish(topics, data);
```

- `topics` is a tuple of up to four values. Each value is one topic.
- `data` is a single value. It can be a number, an address, a tuple or a custom type.

```rust
env.events().publish((symbol_short!("deposit"), user), amount);
```

Here the event has two topics, the label `deposit` and the user's address, and its data is `amount`.

## Short symbols

```rust
const TOTAL: Symbol = symbol_short!("total");
```

`symbol_short!` accepts up to 9 characters from `a-z`, `A-Z`, `0-9` and `_`. It is evaluated at compile time, so it is cheap to use.

## Choosing topics

Put in the topics whatever a listener would want to filter by: what happened, and who it concerns. Put the details in the data.

## A running total in instance storage

```rust
let current: i128 = env.storage().instance().get(&TOTAL).unwrap_or(0);
env.storage().instance().set(&TOTAL, &(current + amount));
```

## Further reading

- Events example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/events
- `Events` API: https://docs.rs/soroban-sdk/latest/soroban_sdk/events/struct.Events.html
