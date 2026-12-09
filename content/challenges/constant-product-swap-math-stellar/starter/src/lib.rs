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
    /// Sets the starting reserves. Runs once. (Provided for you.)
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

    /// Returns `(reserve_a, reserve_b)`. (Provided for you.)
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
    ///
    /// Formula (0.3% fee, rounded down):
    ///   amount_in * 997 * reserve_out / (reserve_in * 1000 + amount_in * 997)
    pub fn get_amount_out(
        amount_in: i128,
        reserve_in: i128,
        reserve_out: i128,
    ) -> Result<i128, Error> {
        let _ = (amount_in, reserve_in, reserve_out);
        // TODO 1: return Error::InvalidAmount when amount_in is zero or negative.
        // TODO 2: return Error::EmptyReserves when either reserve is zero or negative.
        // TODO 3: compute the formula above with checked_mul / checked_add,
        //         mapping a failed step to Error::Overflow.
        // TODO 4: divide (integer division rounds down) and return Ok(result).
        todo!()
    }

    /// Trades `amount_in` of one token for the other.
    ///
    /// `buy_a == true`  : the user pays token B and receives token A.
    /// `buy_a == false` : the user pays token A and receives token B.
    pub fn swap(
        env: Env,
        user: Address,
        buy_a: bool,
        amount_in: i128,
        min_out: i128,
    ) -> Result<i128, Error> {
        let _ = (env, user, buy_a, amount_in, min_out);
        // TODO 5: require the user's authorisation.
        // TODO 6: load both reserves from instance storage (Error::NotInitialized if missing).
        // TODO 7: choose (reserve_in, reserve_out) from `buy_a`.
        // TODO 8: price the trade with Self::get_amount_out.
        // TODO 9: return Error::SlippageExceeded when the output is below `min_out`.
        // TODO 10: compute the new reserves with checked_add / checked_sub.
        // TODO 11: compute the product before and after with checked_mul and
        //          return Error::InvariantViolated if it went down.
        // TODO 12: write both reserves back and return Ok(amount_out).
        todo!()
    }
}
