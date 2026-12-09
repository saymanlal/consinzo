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
        let _ = (&env, &user, DAY_IN_SECONDS);
        // TODO 1: require the user's authorization.
        // TODO 2: read the current time from the ledger timestamp.
        // TODO 3: read DataKey::LastCheckIn(user) from persistent storage and
        //         panic with "too early" if fewer than DAY_IN_SECONDS have passed.
        // TODO 4: read DataKey::Count(user) (default 0), add 1, and save both
        //         the new count and the current time.
        // TODO 5: return the new count.
        todo!()
    }

    /// Returns how many times `user` has checked in. Returns 0 for a new user.
    pub fn streak(env: Env, user: Address) -> u32 {
        let _ = (&env, &user);
        // TODO 6: read DataKey::Count(user) from persistent storage, default 0.
        todo!()
    }
}
