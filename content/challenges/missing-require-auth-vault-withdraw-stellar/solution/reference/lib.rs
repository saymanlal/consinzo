#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, Address, Env};

/// Storage keys. `Token` is the asset the vault holds, and every depositor
/// has their own `Balance` entry.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Token,
    Balance(Address),
}

fn read_balance(env: &Env, id: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Balance(id.clone()))
        .unwrap_or(0)
}

fn write_balance(env: &Env, id: &Address, value: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::Balance(id.clone()), &value);
}

fn token_client(env: &Env) -> token::Client<'_> {
    let token: Address = env
        .storage()
        .instance()
        .get(&DataKey::Token)
        .expect("not initialized");
    token::Client::new(env, &token)
}

#[contract]
pub struct VaultContract;

#[contractimpl]
impl VaultContract {
    /// Chooses the token the vault holds. Works only once.
    pub fn initialize(env: Env, token: Address) {
        if env.storage().instance().has(&DataKey::Token) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Token, &token);
    }

    /// Moves `amount` tokens from `from` into the vault and credits them to `from`.
    pub fn deposit(env: Env, from: Address, amount: i128) {
        from.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let balance = read_balance(&env, &from);
        write_balance(&env, &from, balance + amount);
        token_client(&env).transfer(&from, &env.current_contract_address(), &amount);
    }

    /// Takes `amount` tokens out of `owner`'s vault balance and sends them to `to`.
    pub fn withdraw(env: Env, owner: Address, to: Address, amount: i128) {
        // The owner of the balance must sign. Without this line anyone could
        // name a victim as `owner` and themselves as `to`.
        owner.require_auth();

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let balance = read_balance(&env, &owner);
        if balance < amount {
            panic!("insufficient balance");
        }

        write_balance(&env, &owner, balance - amount);
        token_client(&env).transfer(&env.current_contract_address(), &to, &amount);
    }

    /// Returns how many tokens `id` has in the vault (0 if it never deposited).
    pub fn balance(env: Env, id: Address) -> i128 {
        read_balance(&env, &id)
    }
}
