# Explanation: A Simple Token Balance Ledger

## The approach, step by step

1. **One storage entry per address.**
   The key `DataKey::Balance(Address)` carries the owner's address, so each user has a separate entry in persistent storage.

2. **Two private helpers.**
   `read_balance` does `get(&key).unwrap_or(0)` and `write_balance` does `set(&key, &value)`. They live outside `#[contractimpl]`, so they are not callable from outside the contract. Every public function reuses them.

3. **`balance`** simply returns `read_balance`.

4. **`mint`** rejects `amount <= 0`, reads the current balance, and writes `current + amount`.

5. **`transfer`** runs in this order:
   1. `from.require_auth()`
   2. reject `amount <= 0`
   3. read the sender's balance and reject `from_balance < amount`
   4. write `from_balance - amount` for the sender
   5. read the receiver's balance and write `to_balance + amount`

## Why each check exists

- **`unwrap_or(0)`**: an address that never held tokens has no entry at all. Treating "missing" as zero means nobody has to register before receiving tokens.
- **`from.require_auth()`**: without it, anyone could call `transfer(victim, attacker, amount)` and empty the victim's balance. It is the single most important line in the contract.
- **`amount <= 0`**: `i128` is signed. A transfer of `-50` would pass the balance check (any balance is at least `-50`), then subtract `-50` from the sender and add `-50` to the receiver. In other words, it would pull 50 tokens *from the receiver* without their signature. Zero is rejected too, because it does nothing useful.
- **`from_balance < amount`**: stops a sender from spending more than they own, which would create a negative balance. The comparison is strict, so sending the full balance is fine.
- **Persistent storage**: balances must survive for as long as the token exists, and there is one entry per user. Instance storage is loaded on every call and is meant for a handful of contract-wide values, so it is the wrong place for a growing list.

## A detail worth noticing: sending to yourself

If the code read both balances first and wrote both afterwards, `transfer(A, A, 10)` would end by writing `balance + 10` and A would gain tokens from nothing. The reference writes the sender's new balance *before* reading the receiver's balance, so a self-transfer leaves the balance unchanged.
