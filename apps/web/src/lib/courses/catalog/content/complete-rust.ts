import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "rust-mod-1": [
    {
      title: "Variables, integers and strings",
      explain: [
        "A variable is declared with let and cannot be changed unless you add mut. Rust usually works out the type for you, but you can write it after a colon.",
        "Integer types state their size and sign: u64 is an unsigned 64-bit number and i128 is a signed 128-bit number. Contracts use unsigned integers for token amounts, counted in the smallest unit of the token, because decimals are not exact.",
        "Text comes in two forms. String owns its text and can grow. &str is a borrowed view of text stored somewhere else, such as a literal in your code.",
      ],
      example: {
        lang: "Rust",
        code: `fn main() {
    let fee: u64 = 5;              // cannot change
    let mut balance: u64 = 1_000;  // can change
    balance -= fee;

    let name: &str = "vault";
    let mut label = String::from(name);
    label.push_str("-1");
    println!("{label}: {balance}");
}`,
        caption: "Immutable and mutable variables, an integer subtraction, and the two string types.",
      },
      keyPoints: [
        "Variables are immutable unless declared with mut.",
        "Integer types name their size and sign, such as u64 and i128.",
        "String owns text; &str borrows it.",
      ],
    },
    {
      title: "Ownership and borrowing",
      explain: [
        "Every value in Rust has exactly one owner. When the owner goes out of scope, the value is freed. Passing a value to a function moves ownership into it, and the original variable can no longer be used.",
        "To let a function use a value without taking it, pass a reference. &value is a shared, read-only borrow. &mut value is an exclusive borrow that allows changes. You can have many shared borrows or one mutable borrow, never both at once.",
        "The compiler checks these rules, which removes whole classes of memory bugs without a garbage collector.",
      ],
      example: {
        lang: "Rust",
        code: `fn length(s: &String) -> usize { s.len() }
fn shout(s: &mut String) { s.push('!'); }
fn consume(s: String) { println!("{s}"); }

fn main() {
    let mut msg = String::from("gm");
    let n = length(&msg);  // shared borrow
    shout(&mut msg);       // mutable borrow
    consume(msg);          // move: msg is gone
    // length(&msg);       // would not compile
    println!("{n}");
}`,
        caption: "The same string is borrowed for reading, borrowed for writing, and finally moved.",
      },
      keyPoints: [
        "Each value has one owner, and passing by value moves it.",
        "Use & to read and &mut to change without taking ownership.",
        "Many readers or one writer at a time, enforced at compile time.",
      ],
    },
    {
      title: "Structs and enums",
      explain: [
        "A struct groups named fields into one type. Contracts use structs for stored state, for function arguments and for events. Functions that belong to a type are written in an impl block.",
        "An enum is a type that is exactly one of several variants, and each variant can carry its own data. Contracts use enums for message types, status values and errors.",
        "match inspects an enum and runs different code for each variant. The compiler makes you handle every variant, so adding a new one cannot be forgotten somewhere.",
      ],
      example: {
        lang: "Rust",
        code: `struct Account { owner: String, balance: u64 }
enum Action {
    Deposit(u64),
    Withdraw { amount: u64 },
    Close,
}

fn apply(acc: &mut Account, action: Action) {
    match action {
        Action::Deposit(n) => acc.balance += n,
        Action::Withdraw { amount } => acc.balance -= amount,
        Action::Close => acc.balance = 0,
    }
}`,
        caption: "An enum of actions is matched to update a struct, with every variant handled.",
      },
      keyPoints: [
        "Structs hold named fields; enums are one of several variants.",
        "Enum variants can carry data.",
        "match must cover every variant.",
      ],
    },
    {
      title: "Handling errors with Result and Option",
      explain: [
        "Rust has no exceptions and no null. A function that can fail returns Result, which is either Ok with a value or Err with an error. A value that may be missing is an Option, which is either Some with a value or None.",
        "Because both are ordinary enums, the compiler will not let you use the inner value without dealing with the failure case.",
        "The question mark operator keeps this short. Placed after a Result, it returns the error to the caller if there is one and otherwise gives you the value. In a contract, returning Err makes the transaction fail and its changes are undone.",
      ],
      example: {
        lang: "Rust",
        code: `enum VaultError { Insufficient, Overflow }

fn withdraw(balance: u64, amount: u64) -> Result<u64, VaultError> {
    if amount > balance {
        return Err(VaultError::Insufficient);
    }
    Ok(balance - amount)
}

fn move_funds(from: u64, to: u64, amount: u64) -> Result<(u64, u64), VaultError> {
    let new_from = withdraw(from, amount)?;
    let new_to = to.checked_add(amount).ok_or(VaultError::Overflow)?;
    Ok((new_from, new_to))
}`,
        caption: "Errors are returned as values, and the question mark passes them up to the caller.",
      },
      keyPoints: [
        "Result is Ok or Err; Option is Some or None.",
        "The ? operator returns early on an error.",
        "Avoid unwrap in contract code, because it panics instead of returning a clear error.",
      ],
    },
  ],
  "rust-mod-2": [
    {
      title: "Solana: programs, accounts and Anchor",
      explain: [
        "On Solana a smart contract is called a program. A program holds only code. All data lives in separate accounts, and every call, called an instruction, must list the accounts it will read or write.",
        "Anchor is the most used framework for Solana programs. You write instruction handlers inside a module marked with the program attribute. For each handler you define a struct that lists the accounts it needs, and Anchor checks them before your code runs.",
        "A struct marked with the account attribute describes the data stored in an account that your program owns.",
      ],
      example: {
        lang: "Rust",
        code: `#[program]
pub mod counter {
    use super::*;
    pub fn increment(ctx: Context<Increment>) -> Result<()> {
        ctx.accounts.counter.count += 1;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Increment<'info> {
    #[account(mut)]
    pub counter: Account<'info, Counter>,
}`,
        caption: "An Anchor instruction that adds one to a counter stored in a separate account.",
      },
      keyPoints: [
        "Solana programs hold code; accounts hold data.",
        "Each instruction lists every account it uses.",
        "Anchor validates the listed accounts before the handler runs.",
      ],
    },
    {
      title: "Soroban: contract functions and storage",
      explain: [
        "Soroban is the smart contract platform on Stellar. A contract is a Rust struct marked with the contract attribute. The public functions in its contractimpl block become the functions users can call.",
        "Each function receives an Env value. Env is the door to everything the chain provides: storage, events, the current ledger and calls to other contracts.",
        "Storage is a key and value store with three kinds: instance, persistent and temporary. They differ in cost and in how long entries live. Stored entries must have their lifetime extended, or they are archived.",
      ],
      example: {
        lang: "Rust",
        code: `use soroban_sdk::{contract, contractimpl, symbol_short, Env, Symbol};
const COUNT: Symbol = symbol_short!("COUNT");

#[contract]
pub struct Counter;

#[contractimpl]
impl Counter {
    pub fn increment(env: Env) -> u32 {
        let count: u32 = env.storage().instance().get(&COUNT).unwrap_or(0) + 1;
        env.storage().instance().set(&COUNT, &count);
        count
    }
}`,
        caption: "A Soroban counter that reads a value from instance storage, adds one and saves it.",
      },
      keyPoints: [
        "Public functions in the contractimpl block are callable on-chain.",
        "Env gives access to storage, events and other contracts.",
        "Storage is instance, persistent or temporary, each with its own lifetime.",
      ],
    },
    {
      title: "NEAR: contract state and methods",
      explain: [
        "A NEAR contract in Rust is a struct plus its methods, built with the near-sdk crate. The near macro marks the struct as the contract state. The SDK loads the struct from storage before each call and saves it afterwards.",
        "The kind of self a method takes decides what it can do. A method with &self only reads state and can be called for free as a view. A method with &mut self can change state and must be called in a transaction.",
        "Every NEAR account has a readable name, and a contract is deployed to one of these accounts.",
      ],
      example: {
        lang: "Rust",
        code: `use near_sdk::near;

#[near(contract_state)]
#[derive(Default)]
pub struct Counter { value: u64 }

#[near]
impl Counter {
    pub fn get(&self) -> u64 { self.value }

    pub fn increment(&mut self) {
        self.value += 1;
    }
}`,
        caption: "A NEAR counter with one view method and one method that changes state.",
      },
      keyPoints: [
        "The contract state is a struct that the SDK loads and saves for you.",
        "&self methods are views; &mut self methods change state.",
        "A contract lives at a named NEAR account.",
      ],
    },
    {
      title: "CosmWasm: instantiate, execute and query",
      explain: [
        "CosmWasm is the contract platform used by many Cosmos chains. A contract exposes a small set of entry points instead of many separate functions.",
        "instantiate runs once when the contract is created and sets up its state. execute handles every call that changes state. query handles read-only calls. Each one receives a message, which is JSON data that the contract decodes into a Rust enum or struct.",
        "Inside execute you match on the message enum to decide what to do. deps gives access to storage, and info tells you who sent the call and which coins came with it.",
      ],
      example: {
        lang: "Rust",
        code: `#[entry_point]
pub fn execute(
    deps: DepsMut,
    _env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> StdResult<Response> {
    match msg {
        ExecuteMsg::Increment {} => {
            COUNT.update(deps.storage, |c| -> StdResult<u64> { Ok(c + 1) })?;
            Ok(Response::new().add_attribute("sender", info.sender))
        }
    }
}`,
        caption: "The execute entry point matches on the message and updates a stored counter.",
      },
      keyPoints: [
        "instantiate sets up, execute writes, query reads.",
        "Calls arrive as JSON messages decoded into Rust types.",
        "info.sender is the address that made the call.",
      ],
    },
  ],
  "rust-mod-3": [
    {
      title: "Solana: program derived addresses and calling other programs",
      explain: [
        "A program derived address, or PDA, is an account address computed from a list of seeds and a program ID. It has no private key. Only the program it was derived from can sign for it, so it is the standard way for a program to own vaults and per-user records.",
        "Because the address is computed, anyone can find a user's account again from the same seeds.",
        "A cross-program invocation, or CPI, is one program calling another, for example the token program to move tokens. When a PDA must authorise the call, the program passes the seeds so the runtime can confirm the signature.",
      ],
      example: {
        lang: "Rust",
        code: `#[derive(Accounts)]
pub struct OpenVault<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + 8,
        seeds = [b"vault", user.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}`,
        caption: "Anchor creates one vault account per user at an address derived from a fixed word and the user's key.",
      },
      keyPoints: [
        "A PDA is derived from seeds and a program ID and has no private key.",
        "Only the deriving program can sign for its PDAs.",
        "A CPI is a call from one program into another.",
      ],
    },
    {
      title: "Soroban: require_auth and the token interface",
      explain: [
        "Soroban checks permission with one call. address.require_auth() makes the transaction fail unless that address approved this exact call. The address can be a normal account or another contract, and the same line covers both.",
        "Call it on the address whose funds or rights are being used, and do it before changing anything.",
        "Soroban tokens share a standard interface with functions such as transfer, balance and approve. Assets issued on Stellar are reachable through the same interface, so one client type works for any token. Amounts are i128 values in the token's smallest unit.",
      ],
      example: {
        lang: "Rust",
        code: `use soroban_sdk::{contract, contractimpl, token, Address, Env};

#[contract]
pub struct Tips;

#[contractimpl]
impl Tips {
    pub fn tip(env: Env, token: Address, from: Address, to: Address, amount: i128) {
        from.require_auth();
        token::Client::new(&env, &token).transfer(&from, &to, &amount);
    }
}`,
        caption: "The sender must authorise the call, then the standard token client moves the tokens.",
      },
      keyPoints: [
        "require_auth fails the call unless that address approved it.",
        "Check authorisation before changing state.",
        "All Soroban tokens can be used through the same token client.",
      ],
    },
    {
      title: "CosmWasm: messages and the cw20 token",
      explain: [
        "A CosmWasm contract does not call another contract in the middle of its own code. Instead it returns a list of messages in its response, and the chain runs them after the contract finishes. If any message fails, the whole transaction is undone.",
        "This design removes the classic reentrancy bug, where a called contract calls back before the first call has finished.",
        "cw20 is the standard interface for fungible tokens, similar to ERC-20 on Ethereum. To move cw20 tokens, you build a message addressed to the token contract and add it to your response.",
      ],
      example: {
        lang: "Rust",
        code: `let transfer = WasmMsg::Execute {
    contract_addr: token_addr.to_string(),
    msg: to_json_binary(&Cw20ExecuteMsg::Transfer {
        recipient: recipient.to_string(),
        amount,
    })?,
    funds: vec![],
};

Ok(Response::new()
    .add_message(transfer)
    .add_attribute("action", "payout"))`,
        caption: "A cw20 transfer is built as a message and returned for the chain to run after this contract.",
      },
      keyPoints: [
        "Contracts return messages; the chain dispatches them afterwards.",
        "A failed message reverts the whole transaction.",
        "cw20 is the fungible token standard for CosmWasm.",
      ],
    },
    {
      title: "Storing collections of data",
      explain: [
        "A normal Rust HashMap or Vec kept inside contract state is loaded and saved as one block. As it grows, every call costs more and can eventually fail. Each framework offers collections that store each entry under its own key instead.",
        "CosmWasm uses Map from the cw-storage-plus crate. NEAR has LookupMap, UnorderedMap and Vector in its SDK. Soroban stores each entry under a key you build, often an enum variant that holds the user's address. On Solana, each record is usually its own account at a derived address.",
      ],
      example: {
        lang: "Rust",
        code: `use cosmwasm_std::{Addr, StdResult, Storage, Uint128};
use cw_storage_plus::Map;

pub const BALANCES: Map<&Addr, Uint128> = Map::new("balances");

pub fn credit(storage: &mut dyn Storage, user: &Addr, amount: Uint128) -> StdResult<()> {
    let current = BALANCES.may_load(storage, user)?.unwrap_or_default();
    BALANCES.save(storage, user, &current.checked_add(amount)?)?;
    Ok(())
}`,
        caption: "A CosmWasm map stores one balance per address and loads only the entry it needs.",
      },
      keyPoints: [
        "Do not keep large standard collections in one stored value.",
        "Use the framework's map types so each entry has its own key.",
        "On Solana, one record usually means one account.",
      ],
    },
  ],
  "rust-mod-4": [
    {
      title: "Unit tests with cargo test",
      explain: [
        "Rust has a test runner built in. A function marked with the test attribute is a test, and the cargo test command compiles the project and runs all of them. A test fails if it panics, which is what the assert macros do when a check is false.",
        "Tests usually sit in a module marked cfg(test) at the bottom of the same file, so they are left out of the real build.",
        "Keep your maths and rules in plain functions that take and return ordinary values. Those can be tested in milliseconds with no blockchain at all.",
      ],
      example: {
        lang: "Rust",
        code: `pub fn fee(amount: u64, bps: u64) -> Option<u64> {
    amount.checked_mul(bps)?.checked_div(10_000)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fee_is_one_percent() {
        assert_eq!(fee(1_000, 100), Some(10));
        assert_eq!(fee(u64::MAX, 2), None); // overflow is reported, not wrapped
    }
}`,
        caption: "A pure fee function with a unit test that checks the normal case and the overflow case.",
      },
      keyPoints: [
        "Mark tests with the test attribute and run them with cargo test.",
        "A test fails when it panics.",
        "Pure functions are the easiest and fastest code to test.",
      ],
    },
    {
      title: "Anchor tests, cw-multi-test and near-workspaces",
      explain: [
        "Unit tests cannot show how a contract behaves on a chain, with real accounts, fees and calls between contracts. Each ecosystem has a tool that runs your compiled contract in a local simulation.",
        "Anchor's test command builds the program, starts a local validator and runs your test files, which are usually written in TypeScript. cw-multi-test is a Rust library that simulates a Cosmos chain in memory, so several contracts can call each other. near-workspaces starts a local NEAR sandbox and lets tests create accounts, deploy contracts and call methods.",
        "Soroban tests use the test environment that ships with its SDK.",
      ],
      example: {
        lang: "Rust",
        code: `#[tokio::test]
async fn increments() -> anyhow::Result<()> {
    let sandbox = near_workspaces::sandbox().await?;
    let wasm = std::fs::read("target/near/counter.wasm")?;
    let contract = sandbox.dev_deploy(&wasm).await?;

    contract.call("increment").transact().await?.into_result()?;

    let value: u64 = contract.view("get").await?.json()?;
    assert_eq!(value, 1);
    Ok(())
}`,
        caption: "A near-workspaces test deploys the compiled contract to a local sandbox, calls it and reads the result.",
      },
      keyPoints: [
        "Integration tests run the compiled contract in a simulated chain.",
        "Anchor, CosmWasm and NEAR each have their own tool for this.",
        "Test failure cases and calls between contracts, not only the happy path.",
      ],
    },
    {
      title: "Checked arithmetic",
      explain: [
        "An integer has a maximum value. Going past it is called overflow, and going below zero for an unsigned type is underflow. In a debug build Rust panics when this happens. In a release build, which is what gets deployed, the number wraps around silently unless overflow checks are switched on.",
        "A wrapped balance can turn a tiny amount into a huge one, so contracts make the failure explicit. checked_add, checked_sub, checked_mul and checked_div return None instead of a wrong answer, and you turn that into an error.",
        "Many projects also set overflow-checks to true in the release profile of Cargo.toml as a second line of defence.",
      ],
      example: {
        lang: "Rust",
        code: `fn deposit(balance: u64, amount: u64) -> Result<u64, &'static str> {
    balance.checked_add(amount).ok_or("balance overflow")
}

fn withdraw(balance: u64, amount: u64) -> Result<u64, &'static str> {
    balance.checked_sub(amount).ok_or("insufficient balance")
}`,
        caption: "Checked add and subtract turn overflow and underflow into clear errors.",
      },
      keyPoints: [
        "Release builds wrap on overflow unless checks are enabled.",
        "Use the checked_ methods for every amount calculation.",
        "Multiply before you divide to keep precision, and check both steps.",
      ],
    },
    {
      title: "Checking signers and account owners",
      explain: [
        "Most contract hacks come from a missing check on who is calling or on what data was passed in. The contract must confirm that the right party approved the action.",
        "On Solana the caller chooses every account passed to the program. Check that the authority account actually signed, that each data account is owned by your program, and that it is the specific account you expect. Anchor's Signer and Account types and constraints such as has_one do these checks for you.",
        "On other chains the same idea applies: compare info.sender in CosmWasm, the predecessor account on NEAR, or call require_auth on Soroban.",
      ],
      example: {
        lang: "Rust",
        code: `#[derive(Accounts)]
pub struct Withdraw<'info> {
    // Account<T> checks the program owns it and the data type matches.
    // has_one checks vault.authority equals the authority account below.
    #[account(mut, has_one = authority)]
    pub vault: Account<'info, Vault>,
    // Signer checks this account signed the transaction.
    pub authority: Signer<'info>,
}

#[account]
pub struct Vault { pub authority: Pubkey, pub balance: u64 }`,
        caption: "Anchor types and one constraint verify the signer, the account owner and the link between them.",
      },
      keyPoints: [
        "Never trust an account or address just because it was passed in.",
        "On Solana, check the signer, the account owner and the account's identity.",
        "Every chain has its own caller check; use it on every sensitive function.",
      ],
    },
  ],
};
