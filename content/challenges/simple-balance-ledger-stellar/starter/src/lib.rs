#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

/// Storage keys. Every address has its own `Balance` entry.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Balance(Address),
}

#[contract]
pub struct LedgerContract;

#[contractimpl]
impl LedgerContract {
    /// Creates `amount` new tokens for `to`.
    pub fn mint(env: Env, to: Address, amount: i128) {
        let _ = (&env, &to, amount);
        // TODO 1: panic with "amount must be positive" when amount <= 0.
        // TODO 2: add amount to the balance stored under DataKey::Balance(to)
        //         in persistent storage.
        todo!()
    }

    /// Returns how many tokens `id` owns (0 if it never received any).
    pub fn balance(env: Env, id: Address) -> i128 {
        let _ = (&env, &id);
        // TODO 3: read DataKey::Balance(id) from persistent storage,
        //         defaulting to 0.
        todo!()
    }

    /// Moves `amount` tokens from `from` to `to`.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        let _ = (&env, &from, &to, amount);
        // TODO 4: require the authorisation of `from`.
        // TODO 5: panic with "amount must be positive" when amount <= 0.
        // TODO 6: panic with "insufficient balance" when `from` owns less
        //         than amount.
        // TODO 7: subtract amount from `from`, add it to `to`, save both.
        todo!()
    }
}
