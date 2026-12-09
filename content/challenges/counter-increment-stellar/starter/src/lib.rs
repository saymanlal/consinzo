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
        let _ = env;
        // TODO: read the count from instance storage (default 0),
        //       add one, save it back under COUNT_KEY and return it
        todo!()
    }

    /// Returns the stored count, or 0 when nothing has been stored yet.
    pub fn get_count(env: Env) -> u32 {
        let _ = env;
        // TODO: read COUNT_KEY from instance storage and fall back to 0
        todo!()
    }

    /// Sets the stored count back to 0.
    pub fn reset(env: Env) {
        let _ = env;
        // TODO: save 0 under COUNT_KEY
        todo!()
    }
}
