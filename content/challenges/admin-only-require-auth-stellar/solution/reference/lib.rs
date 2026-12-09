#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

/// Keys used in the contract's instance storage.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Fee,
}

/// The highest fee the admin may set.
const MAX_FEE: u32 = 1000;

#[contract]
pub struct FeeContract;

#[contractimpl]
impl FeeContract {
    /// Saves the admin once.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
    }

    /// Changes the fee. Only the stored admin may do this.
    pub fn set_fee(env: Env, new_fee: u32) {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .expect("not initialized");
        admin.require_auth();

        if new_fee > MAX_FEE {
            panic!("fee too high");
        }

        env.storage().instance().set(&DataKey::Fee, &new_fee);
    }

    /// Returns the current fee, or 0 when no fee was ever set.
    pub fn get_fee(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::Fee).unwrap_or(0)
    }
}
