#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

/// Keys used in the contract's instance storage.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    FeeBps,
}

/// The highest fee allowed, in basis points (1000 = 10%).
const MAX_FEE_BPS: u32 = 1000;

fn read_admin(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&DataKey::Admin)
        .expect("not initialized")
}

#[contract]
pub struct TreasuryContract;

#[contractimpl]
impl TreasuryContract {
    /// Sets the first admin and the starting fee. Meant to be called once,
    /// right after the contract is deployed.
    ///
    /// SECURITY REVIEW: the admin of the live contract changed and nobody
    /// on the team did it. Find out how and fix it.
    pub fn initialize(env: Env, admin: Address, fee_bps: u32) {
        if fee_bps > MAX_FEE_BPS {
            panic!("fee too high");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::FeeBps, &fee_bps);
    }

    /// Hands the admin role to `new_admin`. Only the current admin may do this.
    pub fn set_admin(env: Env, new_admin: Address) {
        let admin = read_admin(&env);
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &new_admin);
    }

    /// Changes the fee. Only the current admin may do this.
    pub fn set_fee_bps(env: Env, fee_bps: u32) {
        let admin = read_admin(&env);
        admin.require_auth();
        if fee_bps > MAX_FEE_BPS {
            panic!("fee too high");
        }
        env.storage().instance().set(&DataKey::FeeBps, &fee_bps);
    }

    /// Returns the current admin. Panics when the contract was never initialized.
    pub fn admin(env: Env) -> Address {
        read_admin(&env)
    }

    /// Returns the current fee in basis points, or 0 before initialization.
    pub fn fee_bps(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::FeeBps).unwrap_or(0)
    }
}
