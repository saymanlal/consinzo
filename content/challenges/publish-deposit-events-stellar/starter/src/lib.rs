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
        let _ = (&env, &user, amount, TOTAL);
        // TODO 1: require the authorisation of `user`.
        // TODO 2: panic with "amount must be positive" when amount <= 0.
        // TODO 3: read the running total from instance storage (default 0)
        //         and save total + amount back under TOTAL.
        // TODO 4: publish an event. Topics: a tuple holding the short symbol
        //         for the word deposit, then the user. Data: amount.
        todo!()
    }

    /// Returns the sum of all deposits so far.
    pub fn total(env: Env) -> i128 {
        let _ = &env;
        // TODO 5: read TOTAL from instance storage, defaulting to 0.
        todo!()
    }
}
