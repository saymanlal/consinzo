#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

/// Storage keys. Every address has its own `Balance` entry.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Balance(Address),
}

fn read_balance(env: &Env, id: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Balance(id.clone()))
        .unwrap_or(0)
}

fn write_balance(env: &Env, id: &Address, value: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::Balance(id.clone()), &value);
}

#[contract]
pub struct LedgerContract;

#[contractimpl]
impl LedgerContract {
    /// Creates `amount` new tokens for `to`.
    pub fn mint(env: Env, to: Address, amount: i128) {
        if amount <= 0 {
            panic!("amount must be positive");
        }
        let current = read_balance(&env, &to);
        write_balance(&env, &to, current + amount);
    }

    /// Returns how many tokens `id` owns (0 if it never received any).
    pub fn balance(env: Env, id: Address) -> i128 {
        read_balance(&env, &id)
    }

    /// Moves `amount` tokens from `from` to `to`.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let from_balance = read_balance(&env, &from);
        if from_balance < amount {
            panic!("insufficient balance");
        }

        // Write the sender first, then read the receiver. If both are the
        // same address the second read already sees the reduced balance.
        write_balance(&env, &from, from_balance - amount);
        let to_balance = read_balance(&env, &to);
        write_balance(&env, &to, to_balance + amount);
    }
}
