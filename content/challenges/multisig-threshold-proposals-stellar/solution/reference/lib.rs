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
        proposer.require_auth();
        require_signer(&env, &proposer);

        if amount <= 0 {
            panic!("amount must be positive");
        }

        let id: u32 = env.storage().instance().get(&DataKey::NextId).unwrap_or(0);
        let proposal = Proposal {
            to,
            amount,
            approvals: Vec::new(&env),
            executed: false,
        };
        write_proposal(&env, id, &proposal);
        env.storage().instance().set(&DataKey::NextId, &(id + 1));
        id
    }

    /// Adds `signer`'s approval to a proposal.
    pub fn approve(env: Env, signer: Address, proposal_id: u32) {
        signer.require_auth();
        require_signer(&env, &signer);

        let mut proposal = read_proposal(&env, proposal_id);
        if proposal.executed {
            panic!("already executed");
        }
        if proposal.approvals.contains(&signer) {
            panic!("already approved");
        }

        proposal.approvals.push_back(signer);
        write_proposal(&env, proposal_id, &proposal);
    }

    /// Pays out a proposal that has enough approvals. Anyone may call this.
    pub fn execute(env: Env, proposal_id: u32) {
        let mut proposal = read_proposal(&env, proposal_id);
        if proposal.executed {
            panic!("already executed");
        }
        if proposal.approvals.len() < read_threshold(&env) {
            panic!("not enough approvals");
        }

        // Mark and save first, pay second: the proposal can never be paid twice.
        proposal.executed = true;
        write_proposal(&env, proposal_id, &proposal);

        token_client(&env).transfer(
            &env.current_contract_address(),
            &proposal.to,
            &proposal.amount,
        );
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
