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
    /// Instance storage: the address that created the poll.
    Admin,
    /// Instance storage: number of options (valid indexes are 0..options).
    Options,
    /// Instance storage: first ledger sequence at which voting is closed.
    EndLedger,
    /// Persistent storage: vote count of one option.
    Tally(u32),
    /// Persistent storage: present when this address has voted.
    Voted(Address),
}

#[contract]
pub struct PollContract;

#[contractimpl]
impl PollContract {
    pub fn create(env: Env, admin: Address, options: u32, end_ledger: u32) -> Result<(), Error> {
        let _ = (&env, &admin, options, end_ledger);
        // TODO: require the admin's auth.
        // TODO: fail with AlreadyInitialized, NoOptions or InvalidDeadline.
        // TODO: save Admin, Options and EndLedger in instance storage.
        todo!()
    }

    pub fn vote(env: Env, voter: Address, option: u32) -> Result<(), Error> {
        let _ = (&env, &voter, option);
        // TODO: require the voter's auth before anything else.
        // TODO: fail with PollClosed at or after the end ledger.
        // TODO: fail with InvalidOption when option is outside 0..options.
        // TODO: fail with AlreadyVoted if DataKey::Voted(voter) exists, else store it.
        // TODO: add one to DataKey::Tally(option) and extend the TTL of what you wrote.
        todo!()
    }

    pub fn tally(env: Env, option: u32) -> u32 {
        let _ = (&env, option);
        // TODO: return the stored count for this option, or 0.
        todo!()
    }

    pub fn winner(env: Env) -> Result<u32, Error> {
        let _ = &env;
        // TODO: fail with PollStillOpen before the end ledger.
        // TODO: return the option with the most votes, lowest index on a tie.
        todo!()
    }
}
