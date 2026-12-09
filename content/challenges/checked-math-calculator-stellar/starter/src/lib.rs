#![no_std]
use soroban_sdk::{contract, contractimpl};

#[contract]
pub struct CalculatorContract;

#[contractimpl]
impl CalculatorContract {
    /// Returns a + b. Panics when the sum does not fit in a u32.
    pub fn add(a: u32, b: u32) -> u32 {
        let _ = (a, b);
        // TODO: use checked_add and panic with a clear message on overflow
        todo!()
    }

    /// Returns a - b. Panics when b is larger than a.
    pub fn sub(a: u32, b: u32) -> u32 {
        let _ = (a, b);
        // TODO: use checked_sub and panic with a clear message on underflow
        todo!()
    }

    /// Returns a * b. Panics when the product does not fit in a u32.
    pub fn mul(a: u32, b: u32) -> u32 {
        let _ = (a, b);
        // TODO: use checked_mul and panic with a clear message on overflow
        todo!()
    }
}
