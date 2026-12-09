#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Env, String};

/// Every storage key this contract uses.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Name,
    Age,
}

#[contract]
pub struct ProfileContract;

#[contractimpl]
impl ProfileContract {
    /// Saves the name and the age, replacing any earlier profile.
    pub fn set_profile(env: Env, name: String, age: u32) {
        env.storage().instance().set(&DataKey::Name, &name);
        env.storage().instance().set(&DataKey::Age, &age);
    }

    /// Returns the saved name, or "anonymous" when no profile has been saved.
    pub fn get_name(env: Env) -> String {
        env.storage()
            .instance()
            .get(&DataKey::Name)
            .unwrap_or_else(|| String::from_str(&env, "anonymous"))
    }

    /// Returns the saved age, or 0 when no profile has been saved.
    pub fn get_age(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::Age).unwrap_or(0)
    }
}
