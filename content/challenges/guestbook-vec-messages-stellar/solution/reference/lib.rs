#![no_std]
use soroban_sdk::{contract, contractimpl, symbol_short, Address, Env, String, Symbol, Vec};

/// Instance storage key that holds the whole list of messages.
const MESSAGES: Symbol = symbol_short!("MESSAGES");

/// The guestbook never holds more than this many messages.
const MAX_MESSAGES: u32 = 50;

/// Longest allowed message, in bytes.
const MAX_MESSAGE_LEN: u32 = 64;

#[contract]
pub struct Guestbook;

#[contractimpl]
impl Guestbook {
    /// Adds `message` to the guestbook on behalf of `author`.
    pub fn sign(env: Env, author: Address, message: String) {
        author.require_auth();

        if message.len() == 0 {
            panic!("empty message");
        }
        if message.len() > MAX_MESSAGE_LEN {
            panic!("message too long");
        }

        let mut messages: Vec<String> = env
            .storage()
            .instance()
            .get(&MESSAGES)
            .unwrap_or(Vec::new(&env));

        if messages.len() >= MAX_MESSAGES {
            panic!("guestbook full");
        }

        messages.push_back(message);
        env.storage().instance().set(&MESSAGES, &messages);
    }

    /// Returns how many messages are stored.
    pub fn count(env: Env) -> u32 {
        let messages: Vec<String> = env
            .storage()
            .instance()
            .get(&MESSAGES)
            .unwrap_or(Vec::new(&env));
        messages.len()
    }

    /// Returns the message at `index`, or `None` if there is no such position.
    pub fn get(env: Env, index: u32) -> Option<String> {
        let messages: Vec<String> = env
            .storage()
            .instance()
            .get(&MESSAGES)
            .unwrap_or(Vec::new(&env));
        messages.get(index)
    }
}
