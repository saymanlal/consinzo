import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-starknet-mod-1": [
    {
      title: "A validity rollup on Ethereum",
      explain: [
        "Starknet is a layer 2: a separate network that runs transactions outside Ethereum but uses Ethereum as its final record. It collects many transactions into batches and executes them on its own.",
        "For each batch Starknet produces a STARK proof. This is a piece of cryptographic evidence that the batch was executed by the rules. A contract on Ethereum checks the proof and then records the new Starknet state.",
        "This design is called a validity rollup. Ethereum never re-runs the transactions. It only accepts results that come with a correct proof, so an invalid state cannot be finalized.",
      ],
      keyPoints: [
        "Starknet executes transactions off Ethereum and settles the result on Ethereum.",
        "A STARK proof shows that a batch was executed correctly.",
        "Ethereum accepts a new Starknet state only after the proof is verified.",
      ],
    },
    {
      title: "The Cairo VM",
      explain: [
        "Cairo is the language used to write Starknet contracts. Its syntax looks like Rust. Programs run on the Cairo VM, a virtual machine designed so that every step of a run can be proven afterwards.",
        "Your code is compiled in two stages. First it becomes Sierra, a safe middle format that is what you submit to the network. Sierra is then compiled to CASM, the low-level instructions the Cairo VM executes.",
        "The basic value type is felt252, a field element: a whole number below a very large prime. Other types such as u64 and u256 are built on top of it.",
      ],
      example: {
        lang: "Cairo",
        code: `fn sum_to(n: u32) -> u32 {
    let mut total: u32 = 0;
    let mut i: u32 = 1;
    while i <= n {
        total += i;
        i += 1;
    };
    total
}`,
        caption: "A plain Cairo function that adds the numbers from 1 to n and returns the total.",
      },
      keyPoints: [
        "Cairo compiles to Sierra and then to CASM, which the Cairo VM runs.",
        "The VM is built so that execution can be proven with a STARK proof.",
        "felt252 is the basic type; integer types are built on it.",
      ],
    },
    {
      title: "Every account is a smart contract",
      explain: [
        "On Ethereum a normal user account is just a key pair with no code. Starknet has no such accounts. Every account is a deployed contract, and that contract decides which transactions it will accept.",
        "This is called native account abstraction. Because the account is code, it can use rules a plain key cannot: several signers, daily spending limits, a different signature scheme, or session keys that let an app act for a short time.",
        "A wallet on Starknet is therefore a contract plus the keys that the contract trusts. Before first use, the account contract itself has to be deployed.",
      ],
      example: {
        lang: "Cairo",
        code: `#[starknet::interface]
trait IAccount<TState> {
    fn __validate__(self: @TState, calls: Array<Call>) -> felt252;
    fn __execute__(self: @TState, calls: Array<Call>) -> Array<Span<felt252>>;
    fn is_valid_signature(
        self: @TState, hash: felt252, signature: Array<felt252>,
    ) -> felt252;
}`,
        caption: "The standard interface an account contract implements so the network and apps can use it.",
      },
      keyPoints: [
        "Starknet has no code-free accounts; every account is a contract.",
        "The account's code sets the rules for approving transactions.",
        "An account contract must be deployed before it can send transactions.",
      ],
    },
    {
      title: "Validate and execute",
      explain: [
        "A transaction sent from an account runs in two steps. First the network calls the account's validate function. This function checks that the transaction is allowed, usually by verifying a signature against a stored public key.",
        "If validation passes, the network calls the execute function. It receives a list of calls and makes them one by one. Because it is a list, one transaction can do several things together, for example approve a token and then swap it.",
        "If validation fails, the transaction is rejected and nothing is charged. If execution fails, state changes are undone but the fee is still paid.",
      ],
      example: {
        lang: "Cairo",
        code: `fn __validate__(self: @ContractState, calls: Array<Call>) -> felt252 {
    let tx = starknet::get_tx_info().unbox();
    let sig = tx.signature;
    assert(sig.len() == 2, 'bad signature length');
    let ok = check_ecdsa_signature(
        tx.transaction_hash, self.public_key.read(), *sig.at(0), *sig.at(1),
    );
    assert(ok, 'invalid signature');
    starknet::VALIDATED
}`,
        caption: "A simple validate function that accepts a transaction only if it is signed by the stored public key.",
      },
      keyPoints: [
        "Validate decides whether the account accepts the transaction.",
        "Execute performs the list of calls, so one transaction can batch several actions.",
        "A failed execution still costs a fee; a failed validation does not.",
      ],
    },
  ],
  "eco-starknet-mod-2": [
    {
      title: "Contract storage",
      explain: [
        "Each contract has its own storage: a table of slots that stays on the chain between transactions. In Cairo you describe it with a struct named Storage, marked with the storage attribute.",
        "Each field becomes a storage variable. You read it with read and change it with write. For tables keyed by an address or an id, use the Map type, which stores one value per key.",
        "Functions that only read take a snapshot of the state, written with an at sign. Functions that write take the state by ref. This makes it clear from the signature which functions can change storage.",
      ],
      example: {
        lang: "Cairo",
        code: `#[storage]
struct Storage {
    owner: ContractAddress,
    balances: Map<ContractAddress, u256>,
}

fn credit(ref self: ContractState, user: ContractAddress, amount: u256) {
    let current = self.balances.read(user);
    self.balances.write(user, current + amount);
}`,
        caption: "A storage struct with one simple variable and one map, and a function that updates the map.",
      },
      keyPoints: [
        "Storage is declared in a struct named Storage.",
        "Use read and write on variables, and Map for per-key data.",
        "Only functions that take the state by ref can change storage.",
      ],
    },
    {
      title: "From sequencer to proof",
      explain: [
        "A transaction first reaches the sequencer, the node that orders transactions and builds blocks. The sequencer validates and executes it, and includes it in a Starknet block. At this point the transaction is accepted on layer 2.",
        "Next, a prover takes the executed blocks and builds a STARK proof for them. Proving is heavy work, so many blocks are covered by one proof.",
        "Finally the proof and a summary of the state changes are sent to Ethereum. Once the verifier contract accepts the proof, the transaction is accepted on layer 1 and is as final as Ethereum itself.",
      ],
      example: {
        lang: "Text",
        code: `1. Wallet sends the transaction to the sequencer
2. Sequencer validates, executes, puts it in a block   -> accepted on L2
3. Prover builds a STARK proof for many blocks
4. Proof and state changes are posted to Ethereum
5. Verifier contract checks the proof                  -> accepted on L1`,
        caption: "The path a Starknet transaction takes from the wallet to final settlement on Ethereum.",
      },
      keyPoints: [
        "The sequencer orders and executes transactions and produces blocks.",
        "The prover turns many blocks into one STARK proof.",
        "A transaction is fully final once its proof is verified on Ethereum.",
      ],
    },
    {
      title: "Classes and contract instances",
      explain: [
        "Starknet separates code from deployed contracts. A class is the compiled code of a contract. It is identified by its class hash, a fingerprint of that code.",
        "A contract instance is a deployed contract. It has an address and its own storage, and it points to one class for its code. Many instances can share the same class, so common code such as a token or an account only needs to be stored once.",
        "An instance can also switch to a different class if its code allows it. This is how contracts are upgraded on Starknet without a separate proxy contract.",
      ],
      example: {
        lang: "Text",
        code: `class 0x05a1...   (the code, declared once)
  |- contract 0x01ab...   storage: owner = Alice
  |- contract 0x07cd...   storage: owner = Bob`,
        caption: "One declared class with two contract instances, each with its own address and storage.",
      },
      keyPoints: [
        "A class is code, identified by a class hash.",
        "A contract instance has an address and storage and uses one class.",
        "Many instances can be created from a single class.",
      ],
    },
    {
      title: "Paying fees",
      explain: [
        "Every transaction pays a fee to cover the work it causes. On Starknet fees are paid in STRK, the network's own token, and are taken from the account contract that sent the transaction.",
        "The fee has two main parts. One covers computation on Starknet itself. The other covers the cost of publishing data to Ethereum, which changes with Ethereum's own prices.",
        "A transaction states the most it is willing to pay, as a maximum amount and a maximum price for each resource. Wallets estimate the fee first and add a safety margin. You are charged for what was used, not the maximum.",
      ],
      keyPoints: [
        "Fees are paid in STRK by the sending account.",
        "The fee covers Starknet computation and data published to Ethereum.",
        "A transaction sets upper limits; the actual charge can be lower.",
      ],
    },
  ],
  "eco-starknet-mod-3": [
    {
      title: "Scarb projects and Scarb.toml",
      explain: [
        "Scarb is the build tool and package manager for Cairo, similar to Cargo for Rust. It creates projects, downloads dependencies and compiles your code.",
        "A project has a src folder with your Cairo files and a file called Scarb.toml. That file holds the package name, the dependencies and the build settings. To build a Starknet contract you add the starknet dependency and a starknet-contract target.",
        "Run scarb new to create a project and scarb build to compile it. The compiled contract classes are written to the target folder as JSON files.",
      ],
      example: {
        lang: "TOML",
        code: `[package]
name = "counter"
version = "0.1.0"
edition = "2024_07"

[dependencies]
starknet = "2.9.2"

[dev-dependencies]
snforge_std = "0.35.0"

[[target.starknet-contract]]
sierra = true`,
        caption: "A minimal Scarb.toml for a Starknet contract; the version numbers are examples, so use the ones your tools generate.",
      },
      keyPoints: [
        "Scarb builds Cairo projects and manages dependencies.",
        "Scarb.toml holds the package details, dependencies and targets.",
        "scarb build writes compiled classes to the target folder.",
      ],
    },
    {
      title: "Testing with snforge",
      explain: [
        "Starknet Foundry is a toolkit for testing and deploying Starknet contracts. Its test runner is called snforge. Tests are written in Cairo, so you use the same language for contracts and tests.",
        "A test is a function marked with the test attribute. Inside it you can declare and deploy your contract in a simulated chain, call it through a dispatcher (a generated helper for calling a contract) and check results with assert.",
        "snforge also provides cheatcodes: helper functions that change the test environment, for example to pretend a call comes from a certain address. Run the tests with snforge test.",
      ],
      example: {
        lang: "Cairo",
        code: `use snforge_std::{declare, ContractClassTrait, DeclareResultTrait};
use counter::{ICounterDispatcher, ICounterDispatcherTrait};

#[test]
fn increase_adds_one() {
    let class = declare("Counter").unwrap().contract_class();
    let (address, _) = class.deploy(@array![]).unwrap();
    let counter = ICounterDispatcher { contract_address: address };

    counter.increase();
    assert(counter.get() == 1, 'wrong count');
}`,
        caption: "A test that deploys a Counter contract, calls it once and checks the stored value.",
      },
      keyPoints: [
        "snforge runs tests written in Cairo.",
        "Tests deploy contracts in a simulated chain and call them through dispatchers.",
        "Cheatcodes let a test control things such as the caller address.",
      ],
    },
    {
      title: "A local devnet with Katana",
      explain: [
        "A devnet is a private Starknet network running on your own computer. Katana is one such devnet, made by the Dojo team. It starts in a moment and produces blocks as soon as transactions arrive.",
        "Katana comes with accounts that are already deployed and funded. It prints their addresses and private keys when it starts, so you can send transactions right away without a faucet.",
        "Use a devnet to try the full declare and deploy flow and to test a frontend against real RPC calls. Nothing you do there costs real tokens, and restarting gives you a clean chain.",
      ],
      example: {
        lang: "Bash",
        code: `# start a local Starknet node; it prints funded test accounts
katana

# in another terminal, point your tools at its RPC address
# (shown in Katana's start-up output, usually http://localhost:5050)`,
        caption: "Starting Katana and using the RPC address it prints.",
      },
      keyPoints: [
        "Katana is a fast local Starknet network for development.",
        "It starts with pre-funded, pre-deployed accounts.",
        "Use it to rehearse deployment before using a public testnet.",
      ],
    },
    {
      title: "Declare, then deploy",
      explain: [
        "Putting a contract on Starknet takes two steps. Declaring uploads the compiled code and registers it as a class. The network returns a class hash. If the same code was declared before, you can skip this step and reuse the hash.",
        "Deploying creates a contract instance from a class hash. You pass the constructor arguments, and you get back the address of the new contract with its own empty storage.",
        "Starknet Foundry's command line tool sncast does both. It signs with an account you have set up, so that account needs enough tokens to pay the fees.",
      ],
      example: {
        lang: "Bash",
        code: `scarb build

# 1. register the code and get a class hash
sncast --account my_account declare --url "$RPC_URL" --contract-name Counter

# 2. create a contract instance from that class
sncast --account my_account deploy --url "$RPC_URL" --class-hash 0x<class_hash>`,
        caption: "Declaring a contract class and then deploying an instance of it with sncast.",
      },
      keyPoints: [
        "Declare registers code as a class and returns a class hash.",
        "Deploy creates an instance with its own address and storage.",
        "One declared class can be deployed many times.",
      ],
    },
  ],
  "eco-starknet-mod-4": [
    {
      title: "felt252 arithmetic wraps around",
      explain: [
        "A felt252 is a field element: a number that lives in a range from zero up to a very large prime. Arithmetic on it is done modulo that prime. This means results wrap around instead of failing.",
        "If you subtract 10 from a felt252 holding 5, there is no error. You get an enormous number just below the prime. In a balance check this turns a user with too little money into a user with almost unlimited money.",
        "Use integer types such as u64, u128 or u256 for amounts and counters. They panic, which means the transaction stops and reverts, when a result would overflow or go below zero.",
      ],
      example: {
        lang: "Cairo",
        code: `let balance: felt252 = 5;
let wrapped = balance - 10;   // no error: a huge number near the prime

let safe_balance: u256 = 5;
let rest = safe_balance - 10; // panics, so the transaction reverts`,
        caption: "The same subtraction wraps silently with felt252 and stops safely with u256.",
      },
      keyPoints: [
        "felt252 has no overflow or underflow errors.",
        "Use unsigned integer types for balances, amounts and counters.",
        "Integer types panic on overflow and underflow, which reverts the transaction.",
      ],
    },
    {
      title: "Checking the sender in L1 handlers",
      explain: [
        "Contracts on Ethereum (layer 1, or L1) can send messages to Starknet contracts. On Starknet the message is delivered to a function marked as an L1 handler. Bridges use this to credit tokens after a deposit on Ethereum.",
        "The handler receives the Ethereum address that sent the message as its from_address argument. The network fills this in, so it can be trusted. But any Ethereum contract can send a message to your handler.",
        "Always compare from_address with the L1 contract you expect. Without this check, anyone can deploy their own contract on Ethereum and tell your handler to mint or release funds.",
      ],
      example: {
        lang: "Cairo",
        code: `#[l1_handler]
fn handle_deposit(
    ref self: ContractState, from_address: felt252, user: ContractAddress, amount: u256,
) {
    assert(from_address == self.l1_bridge.read(), 'unknown L1 sender');
    let current = self.balances.read(user);
    self.balances.write(user, current + amount);
}`,
        caption: "An L1 handler that only accepts messages from the stored bridge address on Ethereum.",
      },
      keyPoints: [
        "L1 handlers receive messages sent from Ethereum contracts.",
        "Any Ethereum contract can message your handler.",
        "Check from_address against the trusted L1 contract before acting.",
      ],
    },
    {
      title: "Limits on account validation code",
      explain: [
        "The validate step of an account runs before any fee is charged. If validation fails, the sequencer has done work for free. An attacker could abuse this by sending many transactions that are expensive to check and then fail.",
        "To prevent that, validation code is restricted. It gets only a small amount of computation, and it may not depend on the storage of other contracts, because that could change between checking and inclusion.",
        "When you write an account, keep validation short: check the signature and the account's own data, nothing more. Put all other logic in the execute step, where fees are paid.",
      ],
      keyPoints: [
        "Failed validation pays no fee, so it is a target for spam.",
        "Validation has a small computation limit and should read only the account's own storage.",
        "Keep validate minimal and do real work in execute.",
      ],
    },
    {
      title: "Access control with get_caller_address",
      explain: [
        "Many functions should only be usable by certain addresses, such as an owner or an admin. In Cairo you find out who is calling with get_caller_address. It returns the address of the contract that called you directly.",
        "Because user accounts are contracts, the caller is the user's account when they call you themselves. If they go through another contract, the caller is that contract, not the user.",
        "Store the privileged address when the contract is created, and compare it with the caller at the start of each protected function. Audited components such as OpenZeppelin's Ownable do this for you.",
      ],
      example: {
        lang: "Cairo",
        code: `use starknet::get_caller_address;

fn set_fee(ref self: ContractState, new_fee: u256) {
    assert(get_caller_address() == self.owner.read(), 'caller is not owner');
    self.fee.write(new_fee);
}`,
        caption: "A function that only the stored owner is allowed to call.",
      },
      keyPoints: [
        "get_caller_address returns the direct caller of the function.",
        "Check the caller first in every function that changes privileged state.",
        "Prefer audited access control components over writing your own.",
      ],
    },
  ],
};
