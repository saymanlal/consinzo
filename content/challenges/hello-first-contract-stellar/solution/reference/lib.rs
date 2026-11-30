#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Env, String, Symbol};

const GREETING_KEY: Symbol = symbol_short!("GREETING");

#[contract]
pub struct HelloContract;

#[contractimpl]
impl HelloContract {
    pub fn set_greeting(env: Env, message: String) {
        assert!(!message.is_empty(), "empty greeting");
        env.storage().instance().set(&GREETING_KEY, &message);
    }

    pub fn get_greeting(env: Env) -> String {
        env.storage()
            .instance()
            .get(&GREETING_KEY)
            .unwrap_or_else(|| String::from_str(&env, "Hello, Stellar!"))
    }
}
