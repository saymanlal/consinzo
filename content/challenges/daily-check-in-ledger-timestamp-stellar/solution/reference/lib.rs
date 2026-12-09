#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env};

/// Number of seconds a user must wait between two check-ins.
const DAY_IN_SECONDS: u64 = 86_400;

/// Storage keys. Each variant carries the user's address,
/// so every user gets their own storage slot.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    /// Ledger timestamp of the user's most recent check-in (u64).
    LastCheckIn(Address),
    /// Total number of check-ins made by the user (u32).
    Count(Address),
}

#[contract]
pub struct DailyCheckIn;

#[contractimpl]
impl DailyCheckIn {
    /// Records a check-in for `user` and returns their total number of check-ins.
    pub fn check_in(env: Env, user: Address) -> u32 {
        user.require_auth();

        let now: u64 = env.ledger().timestamp();
        let last_key = DataKey::LastCheckIn(user.clone());
        let count_key = DataKey::Count(user.clone());

        if let Some(last) = env.storage().persistent().get::<DataKey, u64>(&last_key) {
            if now < last + DAY_IN_SECONDS {
                panic!("too early");
            }
        }

        let previous: u32 = env.storage().persistent().get(&count_key).unwrap_or(0);
        let count = previous + 1;

        env.storage().persistent().set(&count_key, &count);
        env.storage().persistent().set(&last_key, &now);

        count
    }

    /// Returns how many times `user` has checked in. Returns 0 for a new user.
    pub fn streak(env: Env, user: Address) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::Count(user))
            .unwrap_or(0)
    }
}
