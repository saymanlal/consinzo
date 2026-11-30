#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, String, Symbol};

const GREETING_KEY: Symbol = symbol_short!("GREETING");

#[contract]
pub struct HelloContract;

#[contractimpl]
impl HelloContract {
    pub fn set_greeting(env: Env, message: String) {
        let _ = (env, message);
        // TODO: Reject empty string and store in env.storage().instance()
        todo!()
    }

    pub fn get_greeting(env: Env) -> String {
        let _ = env;
        // TODO: Read from env.storage().instance() with default "Hello, Stellar!"
        todo!()
    }
}
