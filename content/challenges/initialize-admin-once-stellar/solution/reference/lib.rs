#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Address, Env, Symbol};

// The key the admin address is saved under.
const ADMIN_KEY: Symbol = symbol_short!("ADMIN");

#[contract]
pub struct AdminContract;

#[contractimpl]
impl AdminContract {
    /// Records the admin. Works only the first time it is called.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&ADMIN_KEY) {
            panic!("already initialized");
        }
        env.storage().instance().set(&ADMIN_KEY, &admin);
    }

    /// Returns the admin. Panics when the contract has not been initialized.
    pub fn get_admin(env: Env) -> Address {
        env.storage()
            .instance()
            .get(&ADMIN_KEY)
            .expect("not initialized")
    }
}
