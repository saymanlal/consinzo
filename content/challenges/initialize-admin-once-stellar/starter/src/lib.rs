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
        let _ = (env, admin);
        // TODO: panic with "already initialized" when ADMIN_KEY is already stored
        //       (check with env.storage().instance().has(&ADMIN_KEY)),
        //       otherwise save `admin` under ADMIN_KEY
        todo!()
    }

    /// Returns the admin. Panics when the contract has not been initialized.
    pub fn get_admin(env: Env) -> Address {
        let _ = env;
        // TODO: read ADMIN_KEY from instance storage and panic clearly when it is missing
        todo!()
    }
}
