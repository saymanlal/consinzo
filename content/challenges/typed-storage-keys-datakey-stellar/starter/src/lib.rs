#![no_std]
#![allow(unused_imports)]
use soroban_sdk::{contract, contractimpl, contracttype, Env, String};

// TODO: define `pub enum DataKey` with the variants `Name` and `Age`.
//       Mark it with #[contracttype] so it can be used as a storage key.

#[contract]
pub struct ProfileContract;

#[contractimpl]
impl ProfileContract {
    /// Saves the name and the age, replacing any earlier profile.
    pub fn set_profile(env: Env, name: String, age: u32) {
        let _ = (env, name, age);
        // TODO: save `name` under DataKey::Name and `age` under DataKey::Age
        //       in env.storage().instance()
        todo!()
    }

    /// Returns the saved name, or "anonymous" when no profile has been saved.
    pub fn get_name(env: Env) -> String {
        let _ = env;
        // TODO: read DataKey::Name and fall back to String::from_str(&env, "anonymous")
        todo!()
    }

    /// Returns the saved age, or 0 when no profile has been saved.
    pub fn get_age(env: Env) -> u32 {
        let _ = env;
        // TODO: read DataKey::Age and fall back to 0
        todo!()
    }
}
