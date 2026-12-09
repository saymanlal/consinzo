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
    /// Saves the admin once. Already complete: do not change it.
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
    }

    /// Changes the fee. Only the stored admin may do this.
    pub fn set_fee(env: Env, new_fee: u32) {
        let _ = (&env, new_fee, MAX_FEE);
        // TODO 1: read the admin Address from instance storage (DataKey::Admin).
        //         Panic if it is missing (the contract was never initialized).
        // TODO 2: call require_auth() on that admin.
        // TODO 3: panic with "fee too high" when new_fee is above MAX_FEE.
        // TODO 4: save new_fee in instance storage under DataKey::Fee.
        todo!()
    }

    /// Returns the current fee, or 0 when no fee was ever set.
    pub fn get_fee(env: Env) -> u32 {
        let _ = &env;
        // TODO 5: read DataKey::Fee from instance storage, defaulting to 0.
        todo!()
    }
}
