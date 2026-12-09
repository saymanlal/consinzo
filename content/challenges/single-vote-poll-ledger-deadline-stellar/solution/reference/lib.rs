#![no_std]
use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, Env};

/// Extend an entry when it has less than about one day left.
pub const TTL_THRESHOLD: u32 = 17_280;
/// Extend it to about thirty days.
pub const TTL_EXTEND_TO: u32 = 518_400;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    NoOptions = 3,
    InvalidDeadline = 4,
    InvalidOption = 5,
    PollClosed = 6,
    PollStillOpen = 7,
    AlreadyVoted = 8,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Options,
    EndLedger,
    Tally(u32),
    Voted(Address),
}

#[contract]
pub struct PollContract;

#[contractimpl]
impl PollContract {
    pub fn create(env: Env, admin: Address, options: u32, end_ledger: u32) -> Result<(), Error> {
        admin.require_auth();
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(Error::AlreadyInitialized);
        }
        if options == 0 {
            return Err(Error::NoOptions);
        }
        if end_ledger <= env.ledger().sequence() {
            return Err(Error::InvalidDeadline);
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Options, &options);
        env.storage().instance().set(&DataKey::EndLedger, &end_ledger);
        env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        Ok(())
    }

    pub fn vote(env: Env, voter: Address, option: u32) -> Result<(), Error> {
        voter.require_auth();

        let options: u32 = env
            .storage()
            .instance()
            .get(&DataKey::Options)
            .ok_or(Error::NotInitialized)?;
        let end_ledger: u32 = env
            .storage()
            .instance()
            .get(&DataKey::EndLedger)
            .ok_or(Error::NotInitialized)?;

        if env.ledger().sequence() >= end_ledger {
            return Err(Error::PollClosed);
        }
        if option >= options {
            return Err(Error::InvalidOption);
        }

        let voted_key = DataKey::Voted(voter.clone());
        if env.storage().persistent().has(&voted_key) {
            return Err(Error::AlreadyVoted);
        }
        env.storage().persistent().set(&voted_key, &true);
        env.storage()
            .persistent()
            .extend_ttl(&voted_key, TTL_THRESHOLD, TTL_EXTEND_TO);

        let tally_key = DataKey::Tally(option);
        let count: u32 = env.storage().persistent().get(&tally_key).unwrap_or(0);
        env.storage().persistent().set(&tally_key, &(count + 1));
        env.storage()
            .persistent()
            .extend_ttl(&tally_key, TTL_THRESHOLD, TTL_EXTEND_TO);
        env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_EXTEND_TO);
        Ok(())
    }

    pub fn tally(env: Env, option: u32) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::Tally(option))
            .unwrap_or(0)
    }

    pub fn winner(env: Env) -> Result<u32, Error> {
        let options: u32 = env
            .storage()
            .instance()
            .get(&DataKey::Options)
            .ok_or(Error::NotInitialized)?;
        let end_ledger: u32 = env
            .storage()
            .instance()
            .get(&DataKey::EndLedger)
            .ok_or(Error::NotInitialized)?;

        if env.ledger().sequence() < end_ledger {
            return Err(Error::PollStillOpen);
        }

        let mut best_option: u32 = 0;
        let mut best_count: u32 = 0;
        for i in 0..options {
            let count: u32 = env
                .storage()
                .persistent()
                .get(&DataKey::Tally(i))
                .unwrap_or(0);
            if count > best_count {
                best_count = count;
                best_option = i;
            }
        }
        Ok(best_option)
    }
}
