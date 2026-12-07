import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-stellar-mod-1": [
    {
      title: "Classic Stellar accounts",
      explain: [
        "Stellar began as a payments network. A classic account is identified by a public key that starts with G and is controlled by a secret key that starts with S. It must hold a small minimum balance of XLM to exist on the ledger, which is Stellar's name for its shared record.",
        "Classic accounts use built-in operations such as payments and trustlines, with no contract code involved. A trustline is an account's opt-in to hold a particular asset. Soroban contracts sit beside this system, and the same accounts sign contract calls.",
      ],
      example: {
        lang: "Bash",
        code: `# Create a key named alice and fund it on testnet
stellar keys generate alice --network testnet --fund

# Show its public address (starts with G)
stellar keys address alice`,
        caption: "The Stellar CLI creates a testnet account and prints its public key.",
      },
      keyPoints: [
        "Accounts have a G public key and an S secret key.",
        "An account needs a minimum XLM balance to exist.",
        "Classic operations and Soroban contracts share the same accounts.",
      ],
    },
    {
      title: "Soroban contracts and WebAssembly",
      explain: [
        "Soroban is Stellar's smart contract platform. Contracts are written in Rust with the Soroban SDK and compiled to WebAssembly, or Wasm, a compact binary format the network can run safely.",
        "A contract is a set of public functions. Each receives an Env value, which is its doorway to the ledger: storage, events, the current time and calls to other contracts. A deployed contract has an address that starts with C. The SDK types are small and restricted on purpose, which keeps contracts cheap to run and predictable.",
      ],
      example: {
        lang: "Rust",
        code: `#![no_std]
use soroban_sdk::{contract, contractimpl, vec, Env, String, Vec};

#[contract]
pub struct HelloContract;

#[contractimpl]
impl HelloContract {
    pub fn hello(env: Env, to: String) -> Vec<String> {
        vec![&env, String::from_str(&env, "Hello"), to]
    }
}`,
        caption: "A minimal Soroban contract with one function that returns a greeting.",
      },
      keyPoints: [
        "Soroban contracts are Rust compiled to Wasm.",
        "Functions reach the ledger through the Env argument.",
      ],
    },
    {
      title: "XLM and stroops",
      explain: [
        "XLM, also called the lumen, is Stellar's native coin. It pays fees and covers the minimum balance of accounts. Its smallest unit is the stroop, and 1 XLM equals 10,000,000 stroops, which is seven decimal places.",
        "Fees and on-chain amounts are expressed in stroops as whole numbers. Soroban token contracts store amounts as the i128 integer type, a signed 128-bit number, in the token's smallest unit. Convert to decimal form only for display, and never use floating point numbers for money.",
      ],
      example: {
        lang: "Rust",
        code: `const STROOPS_PER_XLM: i128 = 10_000_000;

// 2.5 XLM written in stroops
let amount: i128 = 25_000_000;

let whole = amount / STROOPS_PER_XLM;      // 2
let fraction = amount % STROOPS_PER_XLM;   // 5_000_000`,
        caption: "Amounts are kept as whole stroops and split into parts only for display.",
      },
      keyPoints: [
        "1 XLM = 10,000,000 stroops.",
        "Soroban token amounts are i128 integers in the smallest unit.",
      ],
    },
  ],
  "eco-stellar-mod-2": [
    {
      title: "Instance, persistent and temporary storage",
      explain: [
        "A Soroban contract has three kinds of storage. Instance storage is a small set of values tied to the contract itself, loaded on every call. It suits settings such as the admin address.",
        "Persistent storage holds entries that must not be lost, such as user balances. Each key is a separate ledger entry. Temporary storage is the cheapest and is for data that only matters for a while, such as a short-lived approval. When a temporary entry's lifetime ends it is deleted for good. Choosing the right kind keeps fees low and data safe.",
      ],
      example: {
        lang: "Rust",
        code: `use soroban_sdk::{symbol_short, Address, Env};

pub fn save(env: Env, admin: Address, user: Address) {
    // Contract-wide setting
    env.storage().instance().set(&symbol_short!("admin"), &admin);

    // Long-lived per-user data
    env.storage().persistent().set(&user, &100_i128);

    // Short-lived data that may disappear
    env.storage().temporary().set(&symbol_short!("nonce"), &1_u32);
}`,
        caption: "The same set call is used on each of the three storage kinds.",
      },
      keyPoints: [
        "Instance is for small contract-wide values.",
        "Persistent is for data you cannot lose; temporary is for data you can.",
      ],
    },
    {
      title: "Time to live and extending it",
      explain: [
        "Every stored entry has a time to live, or TTL. It is the number of ledgers the entry will remain live. A ledger is Stellar's block and closes every few seconds. The TTL counts down on its own.",
        "This is how Stellar charges for storage over time: you pay rent to keep data live. Extending the TTL costs a fee based on the entry's size and the extra time. Contracts usually extend an entry when they touch it. The extend call takes a threshold and a target, and only acts when the remaining TTL is below the threshold.",
      ],
      example: {
        lang: "Rust",
        code: `use soroban_sdk::{Address, Env};

pub fn touch(env: Env, user: Address) {
    // If fewer than 1_000 ledgers remain, extend to 10_000
    env.storage().persistent().extend_ttl(&user, 1_000, 10_000);

    // Instance storage is extended as a whole
    env.storage().instance().extend_ttl(1_000, 10_000);
}`,
        caption: "Extending the lifetime of one persistent entry and of the contract instance.",
      },
      keyPoints: [
        "Stored entries expire unless their TTL is extended.",
        "Extending costs a fee, so extend when data is actually used.",
      ],
    },
    {
      title: "Archived data and restoring it",
      explain: [
        "When the TTL of a persistent or instance entry reaches zero, the entry is archived. It is not deleted, but contracts can no longer read it. A call that needs it fails until the entry is restored.",
        "Restoring brings the entry back to live state for a fee. Anyone can do it, not only the original owner. Wallets and tools detect archived entries when they simulate a transaction and can add the restore step for you. Temporary entries are different: once expired they are gone and cannot be restored.",
      ],
      keyPoints: [
        "Expired persistent and instance entries are archived, not deleted.",
        "Archived entries must be restored, for a fee, before they can be used.",
        "Expired temporary entries cannot be recovered.",
      ],
    },
    {
      title: "Resource fees",
      explain: [
        "A Soroban transaction pays for the resources it uses: CPU work, the ledger entries it reads and writes, the bytes of the transaction, and rent for storage. Together these form the resource fee. A separate inclusion fee is the bid to get into a ledger.",
        "You must declare the resources up front, including the list of entries the call will touch. You do not work this out by hand. You simulate the transaction against an RPC server, which returns the resource figures and fee, and then sign and send the prepared transaction.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { rpc } from "@stellar/stellar-sdk";

const server = new rpc.Server("https://soroban-testnet.stellar.org");

// tx is an unsigned transaction that invokes a contract.
// prepareTransaction simulates it and fills in resources and fee.
const prepared = await server.prepareTransaction(tx);

prepared.sign(keypair);
const result = await server.sendTransaction(prepared);`,
        caption: "Simulation fills in the resource limits and fee before the transaction is signed.",
      },
      keyPoints: [
        "Fees reflect CPU, ledger access, transaction size and storage rent.",
        "Simulate first; the result tells you the resources and fee to declare.",
      ],
    },
  ],
  "eco-stellar-mod-3": [
    {
      title: "Project setup with the Soroban SDK",
      explain: [
        "You need Rust and the Stellar CLI. The CLI can create a ready-made project for you. Inside it, each contract is a Rust library crate that depends on the soroban-sdk crate.",
        "Two details matter in the generated files. The contract source starts with the no_std attribute, because contracts cannot use Rust's full standard library. And Cargo.toml sets the crate type to cdylib, which tells Rust to produce a Wasm file. The template also turns on overflow checks for release builds, which you should keep.",
      ],
      example: {
        lang: "Bash",
        code: `stellar contract init hello-project
cd hello-project

# Layout:
#   Cargo.toml                         workspace settings
#   contracts/hello-world/Cargo.toml   contract crate
#   contracts/hello-world/src/lib.rs   contract code
#   contracts/hello-world/src/test.rs  unit tests`,
        caption: "The CLI creates a workspace with one example contract and its tests.",
      },
      keyPoints: [
        "stellar contract init creates a working project.",
        "Contracts are no_std Rust libraries built as cdylib crates.",
      ],
    },
    {
      title: "Unit tests with cargo test",
      explain: [
        "The Soroban SDK includes a test environment that runs your contract as ordinary Rust, with no network. You create an Env, register the contract in it, and call functions through a generated client type named after your contract.",
        "Tests run in milliseconds and can use a debugger. The environment can also pretend that every required authorization was given, so you can test logic first and write separate tests for authorization. Run the tests with the standard cargo test command.",
      ],
      example: {
        lang: "Rust",
        code: `#![cfg(test)]
use super::*;
use soroban_sdk::{vec, Env, String};

#[test]
fn says_hello() {
    let env = Env::default();
    let contract_id = env.register(HelloContract, ());
    let client = HelloContractClient::new(&env, &contract_id);

    let words = client.hello(&String::from_str(&env, "Dev"));
    assert_eq!(words, vec![&env,
        String::from_str(&env, "Hello"), String::from_str(&env, "Dev")]);
}`,
        caption: "A unit test registers the contract in a local Env and calls it through the generated client.",
      },
      keyPoints: [
        "Tests run locally against an in-memory Env.",
        "A client type is generated for each contract.",
      ],
    },
    {
      title: "Building the Wasm file",
      explain: [
        "Before a contract can go on chain it must be compiled to a Wasm file. The Stellar CLI wraps the Rust build with the right target and settings. The output is a file ending in .wasm inside the target folder, and the command prints where it is.",
        "Size matters because you pay to upload and store the code. Build in release mode, which the CLI does by default, and keep dependencies few. The Wasm file is the exact code that will run, so its hash identifies your contract code on the network.",
      ],
      example: {
        lang: "Bash",
        code: `# From the project root
stellar contract build

# The command reports the path of the .wasm file it produced,
# under the target/ directory.`,
        caption: "One command compiles every contract in the workspace to Wasm.",
      },
      keyPoints: [
        "stellar contract build produces the deployable Wasm file.",
        "Smaller Wasm files cost less to upload and store.",
      ],
    },
    {
      title: "Uploading, deploying and invoking with the Stellar CLI",
      explain: [
        "Putting a contract on chain has two parts. Uploading stores the Wasm code on the ledger and gives back its hash. Deploying creates a contract instance that points to that code and has its own address and storage. Many instances can share one upload.",
        "The deploy command can do both steps if you give it the Wasm file directly. Invoking calls a function on an instance. Everything after the double dash is the function name and its arguments. Do all of this on testnet first.",
      ],
      example: {
        lang: "Bash",
        code: `# 1. Upload the code; prints the Wasm hash
stellar contract upload --wasm <PATH_TO_WASM> \\
  --source alice --network testnet

# 2. Create an instance; prints the contract ID (starts with C)
stellar contract deploy --wasm-hash <WASM_HASH> \\
  --source alice --network testnet

# 3. Call a function
stellar contract invoke --id <CONTRACT_ID> \\
  --source alice --network testnet -- hello --to World`,
        caption: "Upload the code, create an instance from its hash, then call a function on it.",
      },
      keyPoints: [
        "Upload stores code; deploy creates an instance with its own address.",
        "invoke calls a function, with arguments after the double dash.",
      ],
    },
  ],
  "eco-stellar-mod-4": [
    {
      title: "Forgetting require_auth",
      explain: [
        "Soroban functions receive addresses as plain arguments. Nothing stops a caller from passing another person's address. The require_auth method on an address is what makes the call fail unless that address actually approved it.",
        "If a function moves funds from an address, or changes anything that belongs to it, call require_auth on that address before doing so. Leaving it out is the most serious and most common Soroban bug: anyone could then act as any user. Review every function and ask whose permission it needs.",
      ],
      example: {
        lang: "Rust",
        code: `pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
    // Fails unless 'from' authorized this exact call
    from.require_auth();

    let from_balance: i128 = env.storage().persistent().get(&from).unwrap_or(0);
    let to_balance: i128 = env.storage().persistent().get(&to).unwrap_or(0);
    assert!(amount > 0 && from_balance >= amount, "bad amount");

    env.storage().persistent().set(&from, &(from_balance - amount));
    env.storage().persistent().set(&to, &(to_balance + amount));
}`,
        caption: "The transfer checks that the sender approved the call before any balance changes.",
      },
      keyPoints: [
        "An address argument is not proof of identity.",
        "Call require_auth on every address whose assets or rights are affected.",
      ],
    },
    {
      title: "Data that expires too early",
      explain: [
        "Storage in Soroban has a lifetime. If you put important data in temporary storage, it will be deleted when its TTL ends. A user's balance or a record that an action already happened could vanish, and with it the protection it gave.",
        "Even persistent data causes trouble if it is archived at a bad moment, because calls fail until someone restores it. Use persistent storage for anything valuable, extend the TTL whenever you read or write it, and remember to extend the contract instance too. Keep temporary storage for data that is safe to lose.",
      ],
      example: {
        lang: "Rust",
        code: `const THRESHOLD: u32 = 17_280;  // extend when below this many ledgers
const EXTEND_TO: u32 = 518_400; // new lifetime in ledgers

pub fn set_balance(env: Env, user: Address, amount: i128) {
    let store = env.storage().persistent();
    store.set(&user, &amount);
    store.extend_ttl(&user, THRESHOLD, EXTEND_TO);

    env.storage().instance().extend_ttl(THRESHOLD, EXTEND_TO);
}`,
        caption: "Each write also extends the lifetime of the entry and of the contract instance.",
      },
      keyPoints: [
        "Never keep valuable data in temporary storage.",
        "Extend TTLs as part of normal reads and writes.",
      ],
    },
    {
      title: "Stopping a contract from being initialized twice",
      explain: [
        "Many contracts need a setup step that records an admin or other settings. If that step is an ordinary function with no guard, anyone can call it again later and replace the admin with themselves.",
        "There are two fixes. A setup function can check whether the setting already exists and stop if it does. Better, recent versions of Soroban support a constructor, a special function that runs exactly once when the contract is deployed, so there is no window in which someone else can call setup first.",
      ],
      example: {
        lang: "Rust",
        code: `use soroban_sdk::{contract, contractimpl, symbol_short, Address, Env};

#[contract]
pub struct Vault;
#[contractimpl]
impl Vault {
    pub fn initialize(env: Env, admin: Address) {
        let key = symbol_short!("admin");
        if env.storage().instance().has(&key) {
            panic!("already initialized");
        }
        env.storage().instance().set(&key, &admin);
    }
}`,
        caption: "The setup function refuses to run when an admin has already been stored.",
      },
      keyPoints: [
        "An unguarded setup function lets anyone take over the contract.",
        "Guard it with a stored flag, or use a constructor that runs once at deployment.",
      ],
    },
    {
      title: "Overflow checks on amounts",
      explain: [
        "An integer overflow happens when a calculation produces a number too large for its type. In Rust release builds, overflow wraps around silently unless overflow checks are turned on. A wrapped balance could turn a huge number into a tiny one.",
        "Protect amounts in two ways. Keep overflow checks enabled in the release profile of Cargo.toml, so an overflow stops the call. And use checked operations where you want to handle the problem yourself. Also reject negative amounts, since i128 is signed and a negative transfer would move funds backwards.",
      ],
      example: {
        lang: "Rust",
        code: `// Cargo.toml should contain:
//   [profile.release]
//   overflow-checks = true

pub fn add_amount(balance: i128, amount: i128) -> i128 {
    if amount < 0 {
        panic!("negative amount");
    }
    match balance.checked_add(amount) {
        Some(total) => total,
        None => panic!("overflow"),
    }
}`,
        caption: "A checked addition stops the call on overflow, and negative amounts are refused.",
      },
      keyPoints: [
        "Keep overflow-checks enabled for release builds.",
        "Use checked arithmetic and reject negative amounts.",
      ],
    },
  ],
};
