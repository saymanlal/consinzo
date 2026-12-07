import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "move-mod-1": [
    {
      title: "Modules, functions and constants",
      explain: [
        "Move code lives in modules. A module is a named container for types and functions, and it is published under an address on the chain. Its full name is the address plus the module name, for example my_addr::math.",
        "A function is private to its module unless you mark it public. A constant is a fixed value set with const and written in capital letters. Constants are often used for limits and error codes. The last expression of a function, written without a semicolon, is its return value.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::math {
    const MAX: u64 = 100;

    public fun add_capped(a: u64, b: u64): u64 {
        let sum = a + b;
        if (sum > MAX) MAX else sum
    }
}`,
        caption: "A module with one constant and one public function that returns a capped sum.",
      },
      keyPoints: [
        "A module is published under an address and holds types and functions.",
        "Functions are private by default; public lets other modules call them.",
        "The final expression without a semicolon is the return value.",
      ],
    },
    {
      title: "Integers, bool, address and vector",
      explain: [
        "Move has only unsigned integers, which means whole numbers that cannot be negative: u8, u16, u32, u64, u128 and u256. The number is the size in bits. Most token amounts use u64. If a calculation goes above the maximum or below zero, the transaction aborts instead of wrapping around.",
        "A bool is true or false. An address identifies an account or a published package and is written with an at sign, such as @0x1. A vector is a growable list where every item has the same type.",
      ],
      example: {
        lang: "Move",
        code: `use std::vector;

fun types_demo(): u64 {
    let small: u8 = 255;
    let amount: u64 = 1_000_000;
    let is_large: bool = amount > (small as u64);
    let owner: address = @0x1;
    let list: vector<u64> = vector[1, 2, 3];
    if (is_large && owner == @0x1) vector::length(&list) else 0
}`,
        caption: "Each basic type in use, including a cast from u8 to u64 with the as keyword.",
      },
      keyPoints: [
        "Integers are unsigned and abort on overflow or underflow.",
        "Integers of different sizes must be cast with as before they are combined.",
        "A vector is a list of values of one type.",
      ],
    },
    {
      title: "Structs and the four abilities: copy, drop, store, key",
      explain: [
        "A struct is a custom type that groups named fields. In Move, every struct declares abilities, which are permissions that say what code may do with a value of that type.",
        "copy allows the value to be duplicated. drop allows it to be thrown away at the end of a function. store allows it to be kept inside other structs in on-chain storage. key allows it to be a top-level item in storage.",
        "A struct with no copy and no drop behaves like a real asset: it cannot be cloned or lost, so the code must put it somewhere. Sui writes public struct; Aptos writes struct.",
      ],
      example: {
        lang: "Move",
        code: `// Plain data: free to copy and discard.
struct Point has copy, drop, store { x: u64, y: u64 }

// An asset: cannot be copied or dropped.
struct Ticket has key, store { seat: u64 }`,
        caption: "Aptos syntax for a plain data struct and an asset-like struct that differ only in their abilities.",
      },
      keyPoints: [
        "Abilities are copy, drop, store and key.",
        "Leaving out copy and drop makes a struct behave like an asset.",
        "The compiler enforces abilities, so mistakes are caught before deployment.",
      ],
    },
    {
      title: "Ownership: moving and borrowing values",
      explain: [
        "Every value has one owner. Passing a value to a function or assigning it to another variable moves it, and the old variable can no longer be used. This is where the language gets its name.",
        "If a function only needs to look at a value, lend it with a reference instead. &value is a read-only borrow and &mut value is a borrow that allows changes. The owner keeps the value after the call ends.",
        "A value without the drop ability must be moved somewhere or unpacked into its fields before the function ends.",
      ],
      example: {
        lang: "Move",
        code: `struct Token { value: u64 }

fun peek(t: &Token): u64 { t.value }

fun consume(t: Token) { let Token { value: _ } = t; }

fun demo() {
    let t = Token { value: 5 };
    let _v = peek(&t);   // borrow: t is still usable
    consume(t);          // move: t is gone after this line
    // peek(&t);         // would not compile
}`,
        caption: "Borrowing leaves the value with its owner, while passing by value moves it away.",
      },
      keyPoints: [
        "Passing by value moves ownership; the old variable becomes unusable.",
        "Use & to read and &mut to change without taking ownership.",
        "Values without drop must be stored, returned or unpacked.",
      ],
    },
  ],
  "move-mod-2": [
    {
      title: "Entry functions and the signer",
      explain: [
        "An entry function is one that a transaction can call directly from a wallet. On Aptos you mark it with the entry keyword. It usually returns nothing, because there is no calling code to receive a value.",
        "On Aptos, the first argument is normally a signer reference. A signer stands for the account that signed the transaction. Code cannot create one, so holding it proves that account approved the call.",
        "Sui has no signer type. A Sui function takes a transaction context, and ctx.sender() gives the address that sent the transaction.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::hello {
    use std::string::String;

    struct Message has key { text: String }

    public entry fun create(account: &signer, text: String) {
        move_to(account, Message { text });
    }
}`,
        caption: "An Aptos entry function that stores a message under the account that signed the transaction.",
      },
      keyPoints: [
        "Entry functions are the ones users call with a transaction.",
        "An Aptos signer is proof of which account authorised the call.",
        "Sui reads the sender from the transaction context instead.",
      ],
    },
    {
      title: "Aptos: resources stored under accounts",
      explain: [
        "On Aptos, a struct with the key ability is called a resource. Resources are stored under account addresses, and each account can hold at most one resource of each type.",
        "move_to places a resource under the signer's account. borrow_global and borrow_global_mut read or change the resource at an address. exists checks whether one is there, and move_from takes it out.",
        "A function that reads or changes a resource lists it after the acquires keyword. This tells the compiler and the reader which storage the function touches.",
      ],
      example: {
        lang: "Move",
        code: `struct Counter has key { value: u64 }

public entry fun init(account: &signer) {
    move_to(account, Counter { value: 0 });
}

public entry fun increment(account: &signer) acquires Counter {
    let addr = signer::address_of(account);
    let counter = borrow_global_mut<Counter>(addr);
    counter.value = counter.value + 1;
}`,
        caption: "A counter resource is created under the user's account and then updated in place.",
      },
      keyPoints: [
        "A resource is a key struct stored under an account address.",
        "One account holds at most one resource of a given type.",
        "Only the module that defines a resource can move or borrow it from storage.",
      ],
    },
    {
      title: "Sui: objects with a unique ID",
      explain: [
        "Sui stores data as objects rather than as resources under accounts. An object is a struct with the key ability whose first field is id of type UID. The UID gives every object a unique identity on the chain.",
        "Each object has an owner. It can be owned by an address, shared so that anyone can use it in a transaction, or frozen so that it never changes. A transaction passes the objects it needs as arguments.",
        "Passing an object as &mut lets a function change it. Only the owner can pass an owned object, so ownership is already a permission check.",
      ],
      example: {
        lang: "Move",
        code: `public struct Counter has key {
    id: UID,
    value: u64,
}

public fun create(ctx: &mut TxContext) {
    let counter = Counter { id: object::new(ctx), value: 0 };
    transfer::transfer(counter, ctx.sender());
}

public fun increment(counter: &mut Counter) {
    counter.value = counter.value + 1;
}`,
        caption: "A Sui object is created with a fresh ID, sent to the caller, and later changed through a mutable reference.",
      },
      keyPoints: [
        "A Sui object is a key struct whose first field is id: UID.",
        "Objects are owned, shared or frozen.",
        "Only the owner can use an owned object in a transaction.",
      ],
    },
    {
      title: "Aborting with error codes",
      explain: [
        "When something is wrong, a Move function aborts. An abort stops the transaction and undoes every change it made, so state is never left half updated. The sender still pays for the gas used.",
        "An abort carries a number called an error code. The usual style is to define each code as a named constant at the top of the module. assert! checks a condition and aborts with the given code when the condition is false.",
        "Clear error names help users, wallets and tests understand why a call failed.",
      ],
      example: {
        lang: "Move",
        code: `const E_NOT_OWNER: u64 = 1;
const E_AMOUNT_ZERO: u64 = 2;

public fun check(caller: address, owner: address, amount: u64) {
    assert!(caller == owner, E_NOT_OWNER);
    if (amount == 0) abort E_AMOUNT_ZERO;
}`,
        caption: "Two named error codes, one raised with assert! and one with a direct abort.",
      },
      keyPoints: [
        "An abort reverts all changes made by the transaction.",
        "Define error codes as named constants.",
        "assert! is the short way to check a condition and abort.",
      ],
    },
  ],
  "move-mod-3": [
    {
      title: "Generics and type parameters",
      explain: [
        "A generic is a function or struct that works with many types. You write a type parameter in angle brackets, such as T, and the caller chooses the real type. This avoids writing the same code once per type.",
        "You can require abilities on a type parameter. Writing T: store means only types with the store ability are accepted. The standard coin types use generics: one coin module handles every currency, and the type parameter says which currency a value is.",
      ],
      example: {
        lang: "Move",
        code: `struct Box<T: store> has store { item: T }

public fun wrap<T: store>(item: T): Box<T> {
    Box { item }
}

public fun unwrap<T: store>(box: Box<T>): T {
    let Box { item } = box;
    item
}`,
        caption: "A generic box that can hold any storable type, with functions to wrap and unwrap it.",
      },
      keyPoints: [
        "Type parameters let one piece of code serve many types.",
        "Ability constraints such as T: store limit which types are allowed.",
        "Two values with different type arguments are different types and cannot be mixed.",
      ],
    },
    {
      title: "The capability pattern for permissions",
      explain: [
        "A capability is a value that proves its holder is allowed to do something. Instead of checking an address against a stored admin, a function asks for the capability as an argument. If you cannot supply it, you cannot call the function.",
        "Only the defining module can create a struct, so the module decides who ever receives a capability. It usually creates one when the module is published and gives it to the publisher.",
        "Capabilities can be passed on or split into narrower ones, such as a separate mint capability and burn capability.",
      ],
      example: {
        lang: "Move",
        code: `public struct AdminCap has key { id: UID }

public struct Config has key { id: UID, fee: u64 }

fun init(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
}

public fun set_fee(_: &AdminCap, config: &mut Config, fee: u64) {
    config.fee = fee;
}`,
        caption: "On Sui, only the holder of the AdminCap object can pass it in and change the fee.",
      },
      keyPoints: [
        "A capability is a value that grants a permission to whoever holds it.",
        "Only the defining module can create the capability.",
        "Requiring it as an argument replaces a manual address check.",
      ],
    },
    {
      title: "Coins and fungible assets on Aptos and Sui",
      explain: [
        "A fungible token is one where every unit is the same, like money. Both chains ship a standard for it in their framework, so you rarely write balance logic yourself.",
        "Aptos has an older Coin standard, where the currency is a type parameter, and a newer Fungible Asset standard, where each asset is described by a metadata object. New tokens generally use Fungible Asset.",
        "On Sui a coin is an object of type Coin with the currency as its type parameter. You can split a coin into two, merge coins together, and transfer them like any other object.",
      ],
      example: {
        lang: "Move",
        code: `// Sui: split an amount off a coin and send it.
public fun pay(coin: &mut Coin<SUI>, amount: u64, to: address, ctx: &mut TxContext) {
    let payment = coin::split(coin, amount, ctx);
    transfer::public_transfer(payment, to);
}

// Aptos: move APT from the signer to another account.
public entry fun pay_apt(sender: &signer, to: address, amount: u64) {
    coin::transfer<AptosCoin>(sender, to, amount);
}`,
        caption: "Sending the native token on each chain using the framework's coin module.",
      },
      keyPoints: [
        "Use the framework token standards instead of writing your own balances.",
        "Aptos has Coin and the newer Fungible Asset standard.",
        "A Sui coin is an object that can be split, merged and transferred.",
      ],
    },
    {
      title: "Emitting events",
      explain: [
        "An event is a record that a contract writes to the transaction output to say something happened. Contracts cannot read events, but apps, indexers and explorers can. They are the usual way for a website to follow activity without scanning all storage.",
        "An event is a normal struct. On Aptos it is marked with the event attribute and needs the drop and store abilities. On Sui it needs copy and drop. Both frameworks provide an emit function in their event module.",
      ],
      example: {
        lang: "Move",
        code: `use aptos_framework::event;

#[event]
struct Deposited has drop, store {
    user: address,
    amount: u64,
}

fun record_deposit(user: address, amount: u64) {
    event::emit(Deposited { user, amount });
}`,
        caption: "An Aptos event struct and the call that emits it.",
      },
      keyPoints: [
        "Events are for off-chain readers; contracts cannot read them.",
        "An event is a struct passed to the framework's emit function.",
        "Emit an event for every important state change.",
      ],
    },
  ],
  "move-mod-4": [
    {
      title: "Unit tests with #[test] and #[expected_failure]",
      explain: [
        "Move has testing built into the language. A function marked with the test attribute is run by the test tool and is left out of the published module. A test passes if it finishes without aborting.",
        "Adding the expected_failure attribute reverses that: the test passes only if the code aborts. You can also name the abort code you expect, which proves the code failed for the right reason. Use this to show that bad input and unauthorised callers are rejected.",
      ],
      example: {
        lang: "Move",
        code: `#[test]
fun add_works() {
    assert!(add_capped(2, 3) == 5, 0);
}

#[test]
#[expected_failure(abort_code = E_AMOUNT_ZERO)]
fun zero_amount_aborts() {
    check(@0x1, @0x1, 0);
}`,
        caption: "One test for the normal path and one that must abort with a specific error code.",
      },
      keyPoints: [
        "Test functions are not included in the published code.",
        "expected_failure makes a test pass only when the code aborts.",
        "Check the abort code, not just that something failed.",
      ],
    },
    {
      title: "Running aptos move test and sui move test",
      explain: [
        "Each chain has a command line tool that compiles your package and runs its tests. Run it from the package folder, the one that contains Move.toml. That file lists the package name, its named addresses and its dependencies.",
        "The tool prints one line per test with PASS or FAIL and the abort code for failures. You can run a subset by giving part of a test name. Tests run locally in a simulated environment, so they cost nothing and need no network.",
      ],
      example: {
        lang: "Bash",
        code: `# Aptos: run all tests, then only tests matching a name
aptos move test
aptos move test --filter add_works

# Sui: run all tests, then only tests matching a name
sui move test
sui move test add_works`,
        caption: "The test commands for Aptos and Sui, with and without a name filter.",
      },
      keyPoints: [
        "Run the test command from the folder that holds Move.toml.",
        "Tests run locally and do not need a network or tokens.",
        "A name filter runs only the tests you are working on.",
      ],
    },
    {
      title: "Checking who the caller is",
      explain: [
        "Move protects assets from being copied or lost, but it does not know who should be allowed to call your function. That check is your job, and forgetting it is one of the most common Move bugs.",
        "On Aptos, take the address from the signer and compare it with the address you expect. Never accept the caller's address as a plain argument, because anyone can type any address.",
        "On Sui, rely on object ownership or a capability, or compare ctx.sender() with a stored address when working with shared objects.",
      ],
      example: {
        lang: "Move",
        code: `public entry fun withdraw(account: &signer, amount: u64) acquires Vault {
    let caller = signer::address_of(account);
    let vault = borrow_global_mut<Vault>(@my_addr);
    assert!(caller == vault.owner, E_NOT_OWNER);
    vault.balance = vault.balance - amount;
}`,
        caption: "An Aptos function that compares the signer's address with the stored owner before changing the vault.",
      },
      keyPoints: [
        "The type system does not check permissions for you.",
        "Take identity from the signer or transaction context, never from an argument.",
        "Shared objects on Sui need an explicit check because anyone can pass them in.",
      ],
    },
    {
      title: "Keeping capabilities from leaking",
      explain: [
        "A capability is only as safe as the code that hands it out. If any public function creates or returns one without a check, every user can get admin rights.",
        "Create capabilities in one place, normally the function that runs once at publish time. Do not give a capability the copy ability, or a holder can make duplicates. Give it store only if you want holders to transfer or wrap it freely.",
        "Also be careful with functions that return a mutable reference to a capability or to the data it protects.",
      ],
      example: {
        lang: "Move",
        code: `// Bad: anyone can call this and receive admin rights.
public fun new_admin_cap(ctx: &mut TxContext): AdminCap {
    AdminCap { id: object::new(ctx) }
}

// Good: created once at publish time and sent to the publisher.
fun init(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
}`,
        caption: "A public constructor leaks the capability, while a private init function gives it out exactly once.",
      },
      keyPoints: [
        "Never expose a public function that mints a capability without a check.",
        "Do not give capabilities the copy ability.",
        "Review every place a capability is created, returned or stored.",
      ],
    },
  ],
};
