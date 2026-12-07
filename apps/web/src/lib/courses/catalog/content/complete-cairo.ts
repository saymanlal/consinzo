import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "cairo-mod-1": [
    {
      title: "Variables, mutability and functions",
      explain: [
        "Cairo's syntax is close to Rust. You declare a variable with let, and it cannot be changed afterwards unless you write let mut. Making change opt-in means a reader knows a value stays the same unless told otherwise.",
        "A function is declared with fn. Each parameter has a name and a type, and the return type follows an arrow. The last expression in the body, written without a semicolon, is the value returned.",
        "Constants are declared with const, need a type, and are fixed when the program is compiled.",
      ],
      example: {
        lang: "Cairo",
        code: `const BONUS: u32 = 10;

fn add_bonus(points: u32) -> u32 {
    points + BONUS
}

fn main() {
    let base: u32 = 5;        // cannot change
    let mut total = add_bonus(base);
    total += 1;               // allowed because of mut
    println!("{}", total);
}`,
        caption: "An immutable variable, a mutable variable, a constant and a function that returns its last expression.",
      },
      keyPoints: [
        "Variables are immutable unless declared with let mut.",
        "Function parameters and return values are always typed.",
        "The last expression without a semicolon is the return value.",
      ],
    },
    {
      title: "felt252 and the integer types",
      explain: [
        "The basic type in Cairo is felt252, short for field element. It is a number between zero and a very large prime, just under 2 to the power 252. Arithmetic on felts wraps around that prime silently, so adding to the largest value brings you back near zero. Felts suit hashes, identifiers and short text.",
        "For amounts and counters, use the integer types: u8, u16, u32, u64, u128 and u256. They are checked, so an overflow or underflow panics and the transaction fails.",
        "Conversions are explicit. into is used when the value always fits, and try_into when it might not.",
      ],
      example: {
        lang: "Cairo",
        code: `fn main() {
    let id: felt252 = 'order-1';      // short text stored as a felt
    let small: u8 = 200;
    let wide: u32 = small.into();      // always fits
    let back: u8 = wide.try_into().unwrap();   // would panic above 255
    let sum: u8 = small + 50;          // fine: 250
    // let bad: u8 = small + 100;      // would panic: overflow
    println!("{} {} {}", id, back, sum);
}`,
        caption: "A felt holding short text, safe and fallible conversions, and checked integer arithmetic.",
      },
      keyPoints: [
        "felt252 arithmetic wraps around a large prime without warning.",
        "Integer types panic on overflow and underflow.",
        "Use integer types for balances and counters.",
      ],
    },
    {
      title: "Structs, enums and pattern matching",
      explain: [
        "A struct groups named fields into one type. An enum is a type that is exactly one of several variants, and a variant may carry data. Together they model most contract data, such as an order and its status.",
        "Types gain common behaviour through derive. Drop lets a value be discarded when it goes out of scope, and Copy lets it be duplicated. Most small data types derive both.",
        "match runs different code for each variant of an enum. The compiler requires every variant to be handled, so a new variant cannot be forgotten.",
      ],
      example: {
        lang: "Cairo",
        code: `#[derive(Drop, Copy)]
struct Order { id: u64, amount: u128 }

#[derive(Drop, Copy)]
enum Status { Open, Filled: u128, Cancelled }

fn paid(order: Order, status: Status) -> u128 {
    match status {
        Status::Open => 0,
        Status::Filled(price) => price * order.amount,
        Status::Cancelled => 0,
    }
}`,
        caption: "A struct and an enum with data, used together in a match that covers every variant.",
      },
      keyPoints: [
        "Structs have named fields; enums are one of several variants.",
        "derive adds traits such as Drop and Copy.",
        "match must handle every variant.",
      ],
    },
    {
      title: "Ownership and snapshots",
      explain: [
        "In Cairo, passing a value to a function moves it there, and the original variable can no longer be used. Types that implement Copy, such as integers, are copied instead. Arrays are not Copy.",
        "A snapshot, written with an at sign, is a read-only view of a value at one moment. Passing a snapshot lets a function read the value while the caller keeps ownership.",
        "When a function needs to change a value, declare the parameter with ref. The caller writes ref as well, and gets the changed value back automatically when the call returns.",
      ],
      example: {
        lang: "Cairo",
        code: `fn count(items: @Array<u32>) -> usize {
    items.len()
}

fn add_item(ref items: Array<u32>, value: u32) {
    items.append(value);
}

fn main() {
    let mut items = array![1, 2];
    let before = count(@items);    // snapshot: items is still ours
    add_item(ref items, 3);        // ref: items is changed in place
    println!("{} {}", before, count(@items));
}`,
        caption: "A snapshot is used for reading and a ref parameter for changing the same array.",
      },
      keyPoints: [
        "Passing a non-Copy value moves it.",
        "A snapshot gives read-only access without moving the value.",
        "ref lets a function change the caller's variable.",
      ],
    },
  ],
  "cairo-mod-2": [
    {
      title: "The #[starknet::contract] module",
      explain: [
        "A Starknet contract is a Cairo module marked with the starknet::contract attribute. The attribute tells the compiler to generate the code that turns a module into something deployable.",
        "Inside the module you find a Storage struct for the saved state, an optional constructor that runs once at deployment, and one or more impl blocks with the functions. An impl block marked abi(embed_v0) makes its functions callable from outside.",
        "The compiler creates a type named ContractState. Every function receives it as self and uses it to reach storage and emit events.",
      ],
      example: {
        lang: "Cairo",
        code: `#[starknet::contract]
mod Counter {
    use starknet::storage::{StoragePointerReadAccess, StoragePointerWriteAccess};

    #[storage]
    struct Storage { count: u64 }

    #[constructor]
    fn constructor(ref self: ContractState, start: u64) {
        self.count.write(start);
    }
}`,
        caption: "The skeleton of a contract: the module attribute, a Storage struct and a constructor.",
      },
      keyPoints: [
        "A contract is a module marked with starknet::contract.",
        "It contains a Storage struct, an optional constructor and impl blocks.",
        "Functions reach state through the generated ContractState type.",
      ],
    },
    {
      title: "The Storage struct and maps",
      explain: [
        "The struct marked with the storage attribute lists every value the contract saves on-chain. Each field is a storage variable. You read it with read and change it with write, through self.",
        "A Map is a key to value table, used for things like a balance per address. Every key starts at the zero value of its type, so reading a key that was never written returns zero rather than an error.",
        "The read and write methods come from traits in starknet::storage, so they must be imported at the top of the module.",
      ],
      example: {
        lang: "Cairo",
        code: `use starknet::storage::{Map, StorageMapReadAccess, StorageMapWriteAccess};
use starknet::storage::{StoragePointerReadAccess, StoragePointerWriteAccess};

#[storage]
struct Storage {
    total: u256,
    balances: Map<ContractAddress, u256>,
}

fn credit(ref self: ContractState, user: ContractAddress, amount: u256) {
    self.balances.write(user, self.balances.read(user) + amount);
    self.total.write(self.total.read() + amount);
}`,
        caption: "A single value and a map in storage, both updated with read and write.",
      },
      keyPoints: [
        "Every saved value is a field of the Storage struct.",
        "Use read and write to access storage variables.",
        "Map keys that were never written read as zero.",
      ],
    },
    {
      title: "Read functions versus write functions",
      explain: [
        "The way a function takes self decides what it can do. A function with self: @ContractState receives a snapshot. It can read storage but the compiler will not let it write. These are view functions, and apps can call them without sending a transaction.",
        "A function with ref self: ContractState can change storage. Calling it needs a transaction, which costs a fee and is recorded on the chain.",
        "The difference is visible in the signature, so a reader can tell which functions may change state without reading their bodies.",
      ],
      example: {
        lang: "Cairo",
        code: `#[abi(embed_v0)]
impl CounterImpl of super::ICounter<ContractState> {
    // Read: snapshot of the state, cannot write.
    fn get(self: @ContractState) -> u64 {
        self.count.read()
    }

    // Write: reference to the state, can change it.
    fn increment(ref self: ContractState) {
        self.count.write(self.count.read() + 1);
    }
}`,
        caption: "One view function and one state-changing function, told apart by how they take self.",
      },
      keyPoints: [
        "self: @ContractState means read-only.",
        "ref self: ContractState means the function can write.",
        "View functions can be called without a transaction.",
      ],
    },
    {
      title: "Finding the caller with get_caller_address",
      explain: [
        "get_caller_address returns the address that called the current function. It is the Starknet equivalent of msg.sender on Ethereum, and it is the basis of every permission check and of per-user records.",
        "On Starknet every user account is itself a smart contract. A transaction starts in the user's account contract, which then calls yours. So the caller is either a user's account or another contract.",
        "A related function, get_contract_address, returns the address of the contract that is running.",
      ],
      example: {
        lang: "Cairo",
        code: `use starknet::{ContractAddress, get_caller_address};

#[constructor]
fn constructor(ref self: ContractState) {
    self.owner.write(get_caller_address());
}

fn deposit(ref self: ContractState, amount: u256) {
    let caller: ContractAddress = get_caller_address();
    self.balances.write(caller, self.balances.read(caller) + amount);
}`,
        caption: "The caller address is saved as owner at deployment and used as the map key for deposits.",
      },
      keyPoints: [
        "get_caller_address returns who called the function.",
        "User accounts on Starknet are contracts too.",
        "Use the caller for permission checks and per-user data.",
      ],
    },
  ],
  "cairo-mod-3": [
    {
      title: "Interfaces with #[starknet::interface]",
      explain: [
        "An interface is a trait that lists a contract's public functions without their bodies. It is the contract's public description: what can be called, with which arguments, and what comes back.",
        "The trait is generic over a state type, usually written TContractState. This lets each function say whether it reads state, with a snapshot, or writes it, with ref.",
        "The contract then implements the trait. Other contracts and tests import the same trait to call it, so the caller and the contract always agree on the function signatures.",
      ],
      example: {
        lang: "Cairo",
        code: `#[starknet::interface]
pub trait ICounter<TContractState> {
    fn get(self: @TContractState) -> u64;
    fn increment(ref self: TContractState);
}`,
        caption: "An interface with one read function and one write function.",
      },
      keyPoints: [
        "An interface lists public functions without bodies.",
        "Each function states whether it reads or writes state.",
        "The same interface is used by the contract and by its callers.",
      ],
    },
    {
      title: "Calling other contracts with dispatchers",
      explain: [
        "For every interface, the compiler generates a dispatcher. A dispatcher is a small struct that holds a contract address and has the interface's functions as methods. Calling a method sends a call to the contract at that address.",
        "If the interface is named ICounter, the generated names are ICounterDispatcher and ICounterDispatcherTrait. You import both, build the dispatcher with the target address, and call it like a normal object.",
        "Inside the called contract, the caller is your contract's address, not the user's. If the call fails, the whole transaction reverts.",
      ],
      example: {
        lang: "Cairo",
        code: `use starknet::ContractAddress;
use super::{ICounterDispatcher, ICounterDispatcherTrait};

fn bump(counter_address: ContractAddress) -> u64 {
    let counter = ICounterDispatcher { contract_address: counter_address };
    counter.increment();
    counter.get()
}`,
        caption: "A dispatcher is built from an address and then used to call another contract's functions.",
      },
      keyPoints: [
        "A dispatcher is generated from an interface.",
        "It holds a contract address and exposes the interface functions.",
        "The called contract sees your contract as the caller.",
      ],
    },
    {
      title: "Events",
      explain: [
        "An event is a record a contract emits to say something happened. Events are stored with the transaction result, not in contract storage. Contracts cannot read them, but apps, indexers and explorers can.",
        "Each event is a struct that derives starknet::Event. A field marked with the key attribute is indexed, which lets off-chain tools filter by it. All of a contract's events are listed as variants of one enum named Event.",
        "You emit an event with self.emit, normally right after the state change it describes.",
      ],
      example: {
        lang: "Cairo",
        code: `#[event]
#[derive(Drop, starknet::Event)]
enum Event { Deposit: Deposit }

#[derive(Drop, starknet::Event)]
struct Deposit {
    #[key]
    user: ContractAddress,
    amount: u256,
}

// inside a function with ref self: ContractState
self.emit(Deposit { user: get_caller_address(), amount });`,
        caption: "An event enum, one event struct with an indexed field, and the call that emits it.",
      },
      keyPoints: [
        "Events are for off-chain readers.",
        "Fields marked key are indexed for filtering.",
        "Emit an event after each important state change.",
      ],
    },
    {
      title: "Reusing code with components",
      explain: [
        "A component is a reusable piece of contract logic with its own storage, events and functions. It is not deployed alone. You embed it into a contract, a bit like plugging in a ready-made part.",
        "Typical components cover ownership, pausing, upgrades and token standards. OpenZeppelin publishes a widely used and audited set for Cairo, so you do not have to write this code yourself.",
        "To use one, declare it with the component macro, add its storage and events to yours, and embed the impl blocks you want. Its functions then become part of your contract.",
      ],
      example: {
        lang: "Cairo",
        code: `component!(path: OwnableComponent, storage: ownable, event: OwnableEvent);

#[abi(embed_v0)]
impl OwnableMixinImpl = OwnableComponent::OwnableMixinImpl<ContractState>;
impl OwnableInternalImpl = OwnableComponent::InternalImpl<ContractState>;

#[storage]
struct Storage {
    fee: u256,
    #[substorage(v0)]
    ownable: OwnableComponent::Storage,
}
// Inside a function: self.ownable.assert_only_owner();`,
        caption: "The OpenZeppelin Ownable component is declared, embedded and given a place in storage, ready for owner checks.",
      },
      keyPoints: [
        "Components are reusable logic with their own storage and events.",
        "They are embedded into a contract, not deployed alone.",
        "Prefer audited components over writing standard logic again.",
      ],
    },
  ],
  "cairo-mod-4": [
    {
      title: "Building with Scarb",
      explain: [
        "Scarb is Cairo's package manager and build tool. It creates projects, downloads dependencies, compiles code and formats it. A project is described by a file named Scarb.toml, which lists the package name, the Cairo edition and the dependencies.",
        "Building a contract produces a Sierra file. Sierra is a safe intermediate form of the program that Starknet accepts. It is designed so that even a failing transaction can be proven, which lets the network charge fees for it.",
        "The build output goes into the target folder. That is what you declare and deploy to the network.",
      ],
      example: {
        lang: "Bash",
        code: `# create a new project folder with Scarb.toml and src/lib.cairo
scarb new counter
cd counter

# compile; contract files are written under target/dev
scarb build

# format the source files
scarb fmt`,
        caption: "The Scarb commands to create, compile and format a Cairo project.",
      },
      keyPoints: [
        "Scarb manages dependencies and builds Cairo projects.",
        "Scarb.toml describes the package.",
        "Contracts compile to Sierra, the form Starknet accepts.",
      ],
    },
    {
      title: "Testing with snforge",
      explain: [
        "Starknet Foundry is the main testing toolkit for Starknet contracts, and snforge is its test runner. Tests are written in Cairo and run locally, with no network needed.",
        "A test is a function marked with the test attribute. Inside it you declare the contract, deploy it to the test environment and call it through its dispatcher, the same way another contract would.",
        "snforge also provides cheatcodes, which are helper functions that change the test environment. For example, one sets the caller address so you can check that a stranger is rejected.",
      ],
      example: {
        lang: "Cairo",
        code: `use snforge_std::{declare, ContractClassTrait, DeclareResultTrait};
use counter::{ICounterDispatcher, ICounterDispatcherTrait};

#[test]
fn increment_adds_one() {
    let class = declare("Counter").unwrap().contract_class();
    let (address, _) = class.deploy(@array![0]).unwrap();
    let counter = ICounterDispatcher { contract_address: address };

    counter.increment();

    assert(counter.get() == 1, 'wrong count');
}`,
        caption: "A test that declares and deploys the Counter contract with a start value of zero, calls it and checks the result.",
      },
      keyPoints: [
        "snforge runs Cairo tests locally with the snforge test command.",
        "Tests deploy the contract and call it through a dispatcher.",
        "Cheatcodes let a test change the caller and other context.",
      ],
    },
    {
      title: "Access control checks",
      explain: [
        "Any external function can be called by anyone unless the code says otherwise. Functions that mint tokens, move funds, change settings or upgrade the contract must check the caller first.",
        "The simplest check compares get_caller_address with an owner address saved in storage and panics if they differ. A panic reverts the transaction. Put the check on the first line of the function, before any state change.",
        "For real projects, use an audited component such as Ownable for a single owner or AccessControl for several roles, rather than writing your own.",
      ],
      example: {
        lang: "Cairo",
        code: `fn set_fee(ref self: ContractState, new_fee: u256) {
    let caller = get_caller_address();
    assert(caller == self.owner.read(), 'caller is not owner');
    self.fee.write(new_fee);
}`,
        caption: "The function reverts unless the caller is the stored owner.",
      },
      keyPoints: [
        "External functions are open to everyone by default.",
        "Check the caller before changing any state.",
        "Missing access control is one of the most common contract bugs.",
      ],
    },
    {
      title: "Messages from Ethereum and L1 handlers",
      explain: [
        "Starknet is a layer 2, a network that settles on Ethereum, which is called layer 1 or L1. The two can send messages to each other. This is how bridges move tokens between them.",
        "A message from Ethereum is delivered to a function marked with the l1_handler attribute. Users cannot call this function directly. Its from_address parameter is filled in by the network with the Ethereum address that sent the message.",
        "Any Ethereum contract can send a message to your handler. The handler must compare from_address with the L1 contract it trusts, or an attacker can send fake deposits.",
      ],
      example: {
        lang: "Cairo",
        code: `#[l1_handler]
fn handle_deposit(
    ref self: ContractState,
    from_address: felt252,
    user: ContractAddress,
    amount: u256,
) {
    assert(from_address == self.l1_bridge.read(), 'unknown L1 sender');
    self.balances.write(user, self.balances.read(user) + amount);
}`,
        caption: "An L1 handler that accepts a deposit message only from the stored Ethereum bridge address.",
      },
      keyPoints: [
        "L1 handlers receive messages sent from Ethereum.",
        "from_address is set by the network, not by the sender's data.",
        "Always check from_address against the trusted L1 contract.",
      ],
    },
  ],
};
