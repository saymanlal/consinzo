#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};

// The key the number is saved under. Use it for both writing and reading.
const NUMBER_KEY: Symbol = symbol_short!("NUMBER");

#[contract]
pub struct NumberContract;

#[contractimpl]
impl NumberContract {
    /// Saves `value` so that later calls can read it.
    pub fn set_number(env: Env, value: u32) {
        let _ = (env, value);
        // TODO: save `value` in env.storage().instance() under NUMBER_KEY
        todo!()
    }

    /// Returns the saved number, or 0 when nothing has been saved yet.
    pub fn get_number(env: Env) -> u32 {
        let _ = env;
        // TODO: read NUMBER_KEY from env.storage().instance() and fall back to 0
        todo!()
    }
}
