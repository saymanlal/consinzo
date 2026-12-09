#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, Address, Env, String};

/// Identifies one allowance: `spender` may spend tokens that belong to `from`.
#[contracttype]
#[derive(Clone)]
pub struct AllowanceKey {
    pub from: Address,
    pub spender: Address,
}

/// How much may still be spent, and the last ledger on which it may be spent.
#[contracttype]
#[derive(Clone)]
pub struct AllowanceValue {
    pub amount: i128,
    pub expiration_ledger: u32,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Decimals,
    Name,
    Symbol,
    Balance(Address),
    Allowance(AllowanceKey),
}

// ---------------------------------------------------------------------------
// Helpers. Everything in this block is complete: use it, do not change it.
// ---------------------------------------------------------------------------

/// Panics when `amount` is below zero.
fn check_nonnegative(amount: i128) {
    if amount < 0 {
        panic!("negative amount is not allowed");
    }
}

fn read_balance(env: &Env, id: &Address) -> i128 {
    env.storage()
        .persistent()
        .get(&DataKey::Balance(id.clone()))
        .unwrap_or(0)
}

fn write_balance(env: &Env, id: &Address, amount: i128) {
    env.storage()
        .persistent()
        .set(&DataKey::Balance(id.clone()), &amount);
}

/// Adds `amount` to the balance of `id`.
fn receive_balance(env: &Env, id: &Address, amount: i128) {
    let balance = read_balance(env, id);
    write_balance(env, id, balance + amount);
}

/// Takes `amount` from the balance of `id`. Panics with "insufficient balance".
fn spend_balance(env: &Env, id: &Address, amount: i128) {
    let balance = read_balance(env, id);
    if balance < amount {
        panic!("insufficient balance");
    }
    write_balance(env, id, balance - amount);
}

/// Returns the allowance `from` gave to `spender`. A missing or expired
/// allowance is returned with an amount of 0.
fn read_allowance(env: &Env, from: &Address, spender: &Address) -> AllowanceValue {
    let key = DataKey::Allowance(AllowanceKey {
        from: from.clone(),
        spender: spender.clone(),
    });
    match env.storage().temporary().get::<DataKey, AllowanceValue>(&key) {
        Some(allowance) if allowance.expiration_ledger >= env.ledger().sequence() => allowance,
        Some(allowance) => AllowanceValue {
            amount: 0,
            expiration_ledger: allowance.expiration_ledger,
        },
        None => AllowanceValue {
            amount: 0,
            expiration_ledger: 0,
        },
    }
}

/// Stores an allowance. A non-zero allowance must not already be expired.
fn write_allowance(
    env: &Env,
    from: &Address,
    spender: &Address,
    amount: i128,
    expiration_ledger: u32,
) {
    if amount > 0 && expiration_ledger < env.ledger().sequence() {
        panic!("expiration_ledger is in the past");
    }
    let key = DataKey::Allowance(AllowanceKey {
        from: from.clone(),
        spender: spender.clone(),
    });
    let allowance = AllowanceValue {
        amount,
        expiration_ledger,
    };
    env.storage().temporary().set(&key, &allowance);
    if amount > 0 {
        // Keep the entry alive until the allowance itself expires.
        let live_for = expiration_ledger - env.ledger().sequence();
        env.storage().temporary().extend_ttl(&key, live_for, live_for);
    }
}

/// Uses up `amount` of the allowance `from` gave to `spender`.
fn spend_allowance(env: &Env, from: &Address, spender: &Address, amount: i128) {
    let _ = (env, from, spender, amount);
    // TODO 1: load the allowance with read_allowance.
    // TODO 2: panic with "insufficient allowance" when its amount is below `amount`.
    // TODO 3: store the reduced amount with write_allowance and keep the
    //         same expiration_ledger.
    todo!()
}

#[contract]
pub struct TokenContract;

#[contractimpl]
impl TokenContract {
    // -----------------------------------------------------------------------
    // Setup and minting. Already complete: do not change these two functions.
    // -----------------------------------------------------------------------

    pub fn initialize(env: Env, admin: Address, decimals: u32, name: String, symbol: String) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        if decimals > 18 {
            panic!("decimals must not be greater than 18");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Decimals, &decimals);
        env.storage().instance().set(&DataKey::Name, &name);
        env.storage().instance().set(&DataKey::Symbol, &symbol);
    }

    pub fn mint(env: Env, to: Address, amount: i128) {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .expect("not initialized");
        admin.require_auth();
        check_nonnegative(amount);
        receive_balance(&env, &to, amount);
        env.events()
            .publish((symbol_short!("mint"), admin, to), amount);
    }

    // -----------------------------------------------------------------------
    // The SEP-41 token interface.
    // -----------------------------------------------------------------------

    /// Returns how much `spender` may still spend from `from`.
    pub fn allowance(env: Env, from: Address, spender: Address) -> i128 {
        let _ = (&env, &from, &spender);
        // TODO 4: return the amount of read_allowance(...).
        todo!()
    }

    /// Lets `spender` spend up to `amount` of `from`'s tokens until
    /// `expiration_ledger`. Replaces any earlier allowance.
    pub fn approve(env: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32) {
        let _ = (&env, &from, &spender, amount, expiration_ledger);
        // TODO 5: require the signature of `from`.
        // TODO 6: reject a negative amount with check_nonnegative.
        // TODO 7: store the allowance with write_allowance.
        // TODO 8: publish the event
        //         topics: (symbol_short!("approve"), from, spender)
        //         data:   (amount, expiration_ledger)
        todo!()
    }

    /// Returns the balance of `id` (0 if it never held tokens).
    pub fn balance(env: Env, id: Address) -> i128 {
        let _ = (&env, &id);
        // TODO 9: return read_balance(...).
        todo!()
    }

    /// Moves `amount` tokens from `from` to `to`.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        let _ = (&env, &from, &to, amount);
        // TODO 10: require the signature of `from`.
        // TODO 11: reject a negative amount.
        // TODO 12: spend_balance from `from`, receive_balance to `to`.
        // TODO 13: publish the event
        //          topics: (symbol_short!("transfer"), from, to)
        //          data:   amount
        todo!()
    }

    /// Moves `amount` tokens from `from` to `to`, using the allowance that
    /// `from` gave to `spender`.
    pub fn transfer_from(env: Env, spender: Address, from: Address, to: Address, amount: i128) {
        let _ = (&env, &spender, &from, &to, amount);
        // TODO 14: require the signature of `spender` (not of `from`).
        // TODO 15: reject a negative amount.
        // TODO 16: spend_allowance, then move the balance like transfer does.
        // TODO 17: publish the same "transfer" event as transfer.
        todo!()
    }

    /// Destroys `amount` of `from`'s tokens.
    pub fn burn(env: Env, from: Address, amount: i128) {
        let _ = (&env, &from, amount);
        // TODO 18: require the signature of `from`, reject a negative amount.
        // TODO 19: spend_balance from `from`.
        // TODO 20: publish the event
        //          topics: (symbol_short!("burn"), from)
        //          data:   amount
        todo!()
    }

    /// Destroys `amount` of `from`'s tokens, using the allowance that `from`
    /// gave to `spender`.
    pub fn burn_from(env: Env, spender: Address, from: Address, amount: i128) {
        let _ = (&env, &spender, &from, amount);
        // TODO 21: require the signature of `spender`, reject a negative amount.
        // TODO 22: spend_allowance, then spend_balance from `from`.
        // TODO 23: publish the same "burn" event as burn.
        todo!()
    }

    pub fn decimals(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::Decimals)
            .expect("not initialized")
    }

    pub fn name(env: Env) -> String {
        env.storage()
            .instance()
            .get(&DataKey::Name)
            .expect("not initialized")
    }

    pub fn symbol(env: Env) -> String {
        env.storage()
            .instance()
            .get(&DataKey::Symbol)
            .expect("not initialized")
    }
}
