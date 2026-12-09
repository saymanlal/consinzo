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
        let _ = (&env, &author, &message, MESSAGES, MAX_MESSAGES, MAX_MESSAGE_LEN);
        // TODO 1: require the author's authorization.
        // TODO 2: panic with "empty message" if the message is empty.
        // TODO 3: panic with "message too long" if it is longer than MAX_MESSAGE_LEN bytes.
        // TODO 4: load the Vec<String> from instance storage, or start a new one.
        // TODO 5: panic with "guestbook full" if it already holds MAX_MESSAGES entries.
        // TODO 6: push the message to the back and save the Vec.
        todo!()
    }

    /// Returns how many messages are stored.
    pub fn count(env: Env) -> u32 {
        let _ = &env;
        // TODO 7: return the length of the stored Vec, or 0 if there is none.
        todo!()
    }

    /// Returns the message at `index`, or `None` if there is no such position.
    pub fn get(env: Env, index: u32) -> Option<String> {
        let _ = (&env, index);
        // TODO 8: look the index up in the stored Vec without panicking.
        todo!()
    }
}
