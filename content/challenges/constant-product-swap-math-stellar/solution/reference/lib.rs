#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, Env};

/// Every way a call to this pool can fail.
#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidAmount = 3,
    EmptyReserves = 4,
    Overflow = 5,
    SlippageExceeded = 6,
    InvariantViolated = 7,
}

/// Keys of the two numbers the pool remembers.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    ReserveA,
    ReserveB,
}

#[contract]
pub struct SwapPool;

#[contractimpl]
impl SwapPool {
    /// Sets the starting reserves. Runs once.
    pub fn initialize(env: Env, reserve_a: i128, reserve_b: i128) -> Result<(), Error> {
        if env.storage().instance().has(&DataKey::ReserveA) {
            return Err(Error::AlreadyInitialized);
        }
        if reserve_a <= 0 || reserve_b <= 0 {
            return Err(Error::InvalidAmount);
        }
        env.storage().instance().set(&DataKey::ReserveA, &reserve_a);
        env.storage().instance().set(&DataKey::ReserveB, &reserve_b);
        Ok(())
    }

    /// Returns `(reserve_a, reserve_b)`.
    pub fn get_reserves(env: Env) -> Result<(i128, i128), Error> {
        let reserve_a: i128 = env
            .storage()
            .instance()
            .get(&DataKey::ReserveA)
            .ok_or(Error::NotInitialized)?;
        let reserve_b: i128 = env
            .storage()
            .instance()
            .get(&DataKey::ReserveB)
            .ok_or(Error::NotInitialized)?;
        Ok((reserve_a, reserve_b))
    }

    /// How many output tokens a trader receives for `amount_in` input tokens.
    pub fn get_amount_out(
        amount_in: i128,
        reserve_in: i128,
        reserve_out: i128,
    ) -> Result<i128, Error> {
        if amount_in <= 0 {
            return Err(Error::InvalidAmount);
        }
        if reserve_in <= 0 || reserve_out <= 0 {
            return Err(Error::EmptyReserves);
        }

        // 0.3% fee: only 997 out of every 1000 input units count for pricing.
        let amount_in_with_fee = amount_in.checked_mul(997).ok_or(Error::Overflow)?;
        let numerator = amount_in_with_fee
            .checked_mul(reserve_out)
            .ok_or(Error::Overflow)?;
        let denominator = reserve_in
            .checked_mul(1000)
            .ok_or(Error::Overflow)?
            .checked_add(amount_in_with_fee)
            .ok_or(Error::Overflow)?;

        // Integer division drops the remainder, so the pool keeps the dust.
        numerator.checked_div(denominator).ok_or(Error::Overflow)
    }

    /// Trades `amount_in` of one token for the other.
    pub fn swap(
        env: Env,
        user: Address,
        buy_a: bool,
        amount_in: i128,
        min_out: i128,
    ) -> Result<i128, Error> {
        user.require_auth();

        let reserve_a: i128 = env
            .storage()
            .instance()
            .get(&DataKey::ReserveA)
            .ok_or(Error::NotInitialized)?;
        let reserve_b: i128 = env
            .storage()
            .instance()
            .get(&DataKey::ReserveB)
            .ok_or(Error::NotInitialized)?;

        // Buying A means paying B in, so B is the input side.
        let (reserve_in, reserve_out) = if buy_a {
            (reserve_b, reserve_a)
        } else {
            (reserve_a, reserve_b)
        };

        let amount_out = Self::get_amount_out(amount_in, reserve_in, reserve_out)?;
        if amount_out < min_out {
            return Err(Error::SlippageExceeded);
        }

        let new_reserve_in = reserve_in.checked_add(amount_in).ok_or(Error::Overflow)?;
        let new_reserve_out = reserve_out
            .checked_sub(amount_out)
            .ok_or(Error::Overflow)?;

        // x * y = k: the product may grow (fees) but must never shrink.
        let k_before = reserve_in.checked_mul(reserve_out).ok_or(Error::Overflow)?;
        let k_after = new_reserve_in
            .checked_mul(new_reserve_out)
            .ok_or(Error::Overflow)?;
        if k_after < k_before {
            return Err(Error::InvariantViolated);
        }

        let (new_reserve_a, new_reserve_b) = if buy_a {
            (new_reserve_out, new_reserve_in)
        } else {
            (new_reserve_in, new_reserve_out)
        };
        env.storage()
            .instance()
            .set(&DataKey::ReserveA, &new_reserve_a);
        env.storage()
            .instance()
            .set(&DataKey::ReserveB, &new_reserve_b);

        Ok(amount_out)
    }
}
