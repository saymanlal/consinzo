# Reference: building blocks for a Soroban multisig

## Custom types in storage

```rust
#[contracttype]
#[derive(Clone)]
pub struct Proposal {
    pub to: Address,
    pub amount: i128,
    pub approvals: Vec<Address>,
    pub executed: bool,
}
```

`#[contracttype]` makes a struct or enum storable and usable as a function argument or return value.

## One entry per id

```rust
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    NextId,
    Proposal(u32),
}

let key = DataKey::Proposal(7);
env.storage().persistent().set(&key, &proposal);
let loaded: Proposal = env.storage().persistent().get(&key).expect("proposal not found");
```

## A counter with a default

```rust
let id: u32 = env.storage().instance().get(&DataKey::NextId).unwrap_or(0);
env.storage().instance().set(&DataKey::NextId, &(id + 1));
```

## Working with `Vec`

```rust
let mut list: Vec<Address> = Vec::new(&env);
list.push_back(alice.clone());
let found: bool = list.contains(&alice);
let size: u32 = list.len();
```

## Signature plus membership

```rust
who.require_auth();              // `who` signed this call
if !signers.contains(&who) {     // `who` is allowed to act
    panic!("not a signer");
}
```

## Paying from the contract

```rust
use soroban_sdk::token;

let client = token::Client::new(&env, &token_address);
client.transfer(&env.current_contract_address(), &to, &amount);
```

Update and save your own state before making this call.

## Further reading

- Auth example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/auth
- Custom types example: https://developers.stellar.org/docs/build/smart-contracts/example-contracts/custom-types
- `Vec` API: https://docs.rs/soroban-sdk/latest/soroban_sdk/struct.Vec.html
