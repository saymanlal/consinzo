#![no_std]
use soroban_sdk::{contract, contractimpl};

#[contract]
pub struct CalculatorContract;

#[contractimpl]
impl CalculatorContract {
    /// Returns a + b. Panics when the sum does not fit in a u32.
    pub fn add(a: u32, b: u32) -> u32 {
        a.checked_add(b).expect("overflow")
    }

    /// Returns a - b. Panics when b is larger than a.
    pub fn sub(a: u32, b: u32) -> u32 {
        a.checked_sub(b).expect("underflow")
    }

    /// Returns a * b. Panics when the product does not fit in a u32.
    pub fn mul(a: u32, b: u32) -> u32 {
        a.checked_mul(b).expect("overflow")
    }
}
