# Explanation: Build a Threshold Multisig with Proposals

## The approach, step by step

### propose

```rust
proposer.require_auth();
require_signer(&env, &proposer);

if amount <= 0 {
    panic!("amount must be positive");
}

let id: u32 = env.storage().instance().get(&DataKey::NextId).unwrap_or(0);
let proposal = Proposal {
    to,
    amount,
    approvals: Vec::new(&env),
    executed: false,
};
write_proposal(&env, id, &proposal);
env.storage().instance().set(&DataKey::NextId, &(id + 1));
id
```

Two questions are answered first: did `proposer` really sign, and is `proposer` on the signer list? Then the amount is validated. Only after that does the function touch storage. The id comes from a counter that starts at 0 and grows by 1, so every proposal gets its own storage entry.

### approve

```rust
signer.require_auth();
require_signer(&env, &signer);

let mut proposal = read_proposal(&env, proposal_id);
if proposal.executed {
    panic!("already executed");
}
if proposal.approvals.contains(&signer) {
    panic!("already approved");
}

proposal.approvals.push_back(signer);
write_proposal(&env, proposal_id, &proposal);
```

The proposal is loaded into a local variable, checked, changed and written back. Changing the local copy alone does nothing: storage only changes when `write_proposal` runs.

### execute

```rust
let mut proposal = read_proposal(&env, proposal_id);
if proposal.executed {
    panic!("already executed");
}
if proposal.approvals.len() < read_threshold(&env) {
    panic!("not enough approvals");
}

proposal.executed = true;
write_proposal(&env, proposal_id, &proposal);

token_client(&env).transfer(
    &env.current_contract_address(),
    &proposal.to,
    &proposal.amount,
);
```

## Why each check exists

- **`require_auth` and `require_signer` together.** `require_auth` proves the address signed. It says nothing about who that address is. Without `require_signer`, any account in the world could approve. Without `require_auth`, anyone could pass a real signer's address as an argument and approve in their name.
- **`already approved`.** The threshold counts people, not calls. If one signer could approve twice, a 2-of-3 multisig would really be 1-of-3.
- **`already executed` in `approve`.** Approving a finished proposal is always a mistake, and rejecting it keeps the stored record of who approved the payment honest.
- **`<` and not `<=`.** A threshold of 2 means two approvals are enough. With `<=` the contract would silently demand three, and a 3-of-3 multisig could never pay at all.
- **`already executed` in `execute`.** Without it, the same approved proposal could be executed again and again until the treasury is empty.
- **Mark, save, then pay.** The proposal is marked executed and written to storage before the token contract is called. This is the checks-effects-interactions order. When the external call starts, the contract's own state already says "paid", so no path through that call can pay a second time.
- **No `require_auth` in `execute`.** The approvals are the authorisation. Letting anyone trigger the payment means a signer who lost access cannot block a payment the group already agreed on.
- **Approvals start empty.** Proposing and approving are separate decisions. If you want the proposer's approval to count, they call `approve` like everyone else, and the stored record shows it.

## What a production multisig adds

This contract shows the core mechanism. Real ones usually add proposal expiry, a way to change signers and threshold through a proposal, a check for duplicate addresses in the signer list, events for every step, and TTL extension for the persistent proposal entries.
