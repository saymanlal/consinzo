#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};

// The key the count is saved under.
const COUNT_KEY: Symbol = symbol_short!("COUNT");

#[contract]
pub struct CounterContract;

#[contractimpl]
impl CounterContract {
    /// Adds one to the stored count and returns the new count.
    pub fn increment(env: Env) -> u32 {
        let mut count: u32 = env.storage().instance().get(&COUNT_KEY).unwrap_or(0);
        count += 1;
        env.storage().instance().set(&COUNT_KEY, &count);
        count
    }

    /// Returns the stored count, or 0 when nothing has been stored yet.
    pub fn get_count(env: Env) -> u32 {
        env.storage().instance().get(&COUNT_KEY).unwrap_or(0)
    }

    /// Sets the stored count back to 0.
    pub fn reset(env: Env) {
        env.storage().instance().set(&COUNT_KEY, &0u32);
    }
}
