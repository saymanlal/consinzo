#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, Address, Env, Vec};

/// Storage keys. The first four live in instance storage, and every proposal
/// has its own entry in persistent storage.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Signers,
    Threshold,
    Token,
    NextId,
    Proposal(u32),
}

/// A request to pay `amount` tokens from the multisig to `to`.
#[contracttype]
#[derive(Clone)]
pub struct Proposal {
    pub to: Address,
    pub amount: i128,
    /// The signers who approved so far. Each signer appears at most once.
    pub approvals: Vec<Address>,
    pub executed: bool,
}

/// Panics with "not a signer" unless `who` is on the signer list.
fn require_signer(env: &Env, who: &Address) {
    let signers: Vec<Address> = env
        .storage()
        .instance()
        .get(&DataKey::Signers)
        .expect("not initialized");
    if !signers.contains(who) {
        panic!("not a signer");
    }
}

fn read_threshold(env: &Env) -> u32 {
    env.storage()
        .instance()
        .get(&DataKey::Threshold)
        .expect("not initialized")
}

/// Loads a proposal. Panics with "proposal not found" for an unknown id.
fn read_proposal(env: &Env, proposal_id: u32) -> Proposal {
    env.storage()
        .persistent()
        .get(&DataKey::Proposal(proposal_id))
        .expect("proposal not found")
}

fn write_proposal(env: &Env, proposal_id: u32, proposal: &Proposal) {
    env.storage()
        .persistent()
        .set(&DataKey::Proposal(proposal_id), proposal);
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
pub struct MultisigContract;

#[contractimpl]
impl MultisigContract {
    /// Sets the signer list, the threshold and the token. Already complete:
    /// do not change it.
    pub fn initialize(env: Env, signers: Vec<Address>, threshold: u32, token: Address) {
        if env.storage().instance().has(&DataKey::Signers) {
            panic!("already initialized");
        }
        if threshold == 0 || threshold > signers.len() {
            panic!("invalid threshold");
        }
        env.storage().instance().set(&DataKey::Signers, &signers);
        env.storage().instance().set(&DataKey::Threshold, &threshold);
        env.storage().instance().set(&DataKey::Token, &token);
    }

    /// Creates a new proposal to pay `amount` tokens to `to` and returns its id.
    /// Ids start at 0 and go up by 1.
    pub fn propose(env: Env, proposer: Address, to: Address, amount: i128) -> u32 {
        let _ = (&env, &proposer, &to, amount);
        // TODO 1: require the signature of `proposer`.
        // TODO 2: make sure `proposer` is a signer (use require_signer).
        // TODO 3: panic with "amount must be positive" when amount <= 0.
        // TODO 4: read the next id from instance storage (DataKey::NextId, default 0).
        // TODO 5: build a Proposal with no approvals and executed = false,
        //         and save it with write_proposal.
        // TODO 6: store id + 1 under DataKey::NextId and return the id.
        todo!()
    }

    /// Adds `signer`'s approval to a proposal.
    pub fn approve(env: Env, signer: Address, proposal_id: u32) {
        let _ = (&env, &signer, proposal_id);
        // TODO 7: require the signature of `signer` and make sure it is a signer.
        // TODO 8: load the proposal with read_proposal.
        // TODO 9: panic with "already executed" when the proposal was executed.
        // TODO 10: panic with "already approved" when `signer` is already in
        //          proposal.approvals.
        // TODO 11: push `signer` onto proposal.approvals and save the proposal.
        todo!()
    }

    /// Pays out a proposal that has enough approvals. Anyone may call this.
    pub fn execute(env: Env, proposal_id: u32) {
        let _ = (&env, proposal_id);
        // TODO 12: load the proposal and panic with "already executed" when
        //          it was executed before.
        // TODO 13: panic with "not enough approvals" when the number of
        //          approvals is below read_threshold(&env).
        // TODO 14: set proposal.executed = true and save the proposal.
        // TODO 15: send proposal.amount tokens from this contract to
        //          proposal.to with token_client(&env).transfer(...).
        todo!()
    }

    /// Returns a proposal. Panics with "proposal not found" for an unknown id.
    pub fn get_proposal(env: Env, proposal_id: u32) -> Proposal {
        read_proposal(&env, proposal_id)
    }

    /// Returns how many approvals are needed to execute a proposal.
    pub fn threshold(env: Env) -> u32 {
        read_threshold(&env)
    }
}
