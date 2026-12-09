#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Address, Env, Symbol};

/// Instance storage key of the running total of all deposits.
const TOTAL: Symbol = symbol_short!("total");

#[contract]
pub struct DepositContract;

#[contractimpl]
impl DepositContract {
    /// Records a deposit of `amount` by `user` and announces it with an event.
    pub fn deposit(env: Env, user: Address, amount: i128) {
        user.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let current: i128 = env.storage().instance().get(&TOTAL).unwrap_or(0);
        env.storage().instance().set(&TOTAL, &(current + amount));

        env.events()
            .publish((symbol_short!("deposit"), user), amount);
    }

    /// Returns the sum of all deposits so far.
    pub fn total(env: Env) -> i128 {
        env.storage().instance().get(&TOTAL).unwrap_or(0)
    }
}
