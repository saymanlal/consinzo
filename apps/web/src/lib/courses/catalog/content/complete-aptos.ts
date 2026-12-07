import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-aptos-mod-1": [
    {
      title: "The Aptos Move VM",
      explain: [
        "Aptos runs smart contracts written in Move. The Move virtual machine, or VM, is the program inside each node that executes compiled Move code, called bytecode.",
        "Before any code is stored, a bytecode verifier checks it. It rejects code that breaks Move's safety rules, for example code that copies a value that must not be copied. Move treats assets as resources: values that cannot be duplicated or silently thrown away. The VM enforces this for every module, so a token cannot be created out of thin air or lost through a coding slip.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::hello {
    use std::string::{Self, String};

    #[view]
    public fun message(): String {
        string::utf8(b"Hello, Aptos")
    }
}`,
        caption: "A small Move module with one read-only function.",
      },
      keyPoints: [
        "The Move VM executes verified Move bytecode.",
        "Resources cannot be copied or dropped unless their type allows it.",
      ],
    },
    {
      title: "Accounts and addresses",
      explain: [
        "An Aptos account is identified by a 32-byte address, written as hex starting with 0x. An account can hold both code and data. It also has a sequence number that counts its transactions and stops an old transaction from being replayed.",
        "The key that controls an account can be changed, a process called key rotation, while the address stays the same. So an address is a stable identity and not simply a public key. The Aptos CLI can create an account for you and fund it on a test network through a faucet.",
      ],
      example: {
        lang: "Bash",
        code: `# Create a local profile with a new key and account on devnet
aptos init --network devnet

# Ask the faucet for test coins for that profile
aptos account fund-with-faucet --account default`,
        caption: "The CLI sets up a devnet account and funds it with test APT.",
      },
      keyPoints: [
        "Addresses are 32 bytes and stay fixed even if the key is rotated.",
        "Accounts hold modules and resources and track a sequence number.",
      ],
    },
    {
      title: "Modules are published to accounts",
      explain: [
        "A module is a unit of Move code: a set of struct types and functions. On Aptos a module is published to an account and lives at that account's address. Its full name is the address followed by the module name.",
        "Other code and transactions refer to a function by address, module and function name. In source code you normally use a named address, a placeholder such as my_addr that is replaced by a real address when you compile. This lets the same source be published under different accounts.",
      ],
      example: {
        lang: "Move",
        code: `// my_addr is a named address, filled in at compile time
module my_addr::counter {
    public entry fun say_hi() {
        // callable in a transaction as:
        //   <address>::counter::say_hi
    }
}`,
        caption: "A module is declared under an address, and its functions are called by that full path.",
      },
      keyPoints: [
        "A module's identity is its publishing address plus its name.",
        "Named addresses keep source code independent of a specific account.",
      ],
    },
    {
      title: "Resources are stored under accounts",
      explain: [
        "A resource is a struct value stored on chain under an account address. A struct can be stored this way only if it has the key ability. An ability is a permission attached to a type.",
        "A user's data therefore sits under the user's own account, not inside the contract that defined it. Only the module that declares a struct can create it, change its fields or move it into storage. Other modules must go through that module's functions. This is how Move keeps data safe from outside code.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::counter {
    struct Counter has key {
        value: u64,
    }

    // Stores a Counter under the caller's own account
    public entry fun create(account: &signer) {
        move_to(account, Counter { value: 0 });
    }
}`,
        caption: "A struct with the key ability is placed under the signer's account with move_to.",
      },
      keyPoints: [
        "Resources live under account addresses.",
        "Only the defining module can create or modify its struct types.",
      ],
    },
  ],
  "eco-aptos-mod-2": [
    {
      title: "Global storage: address plus type",
      explain: [
        "Aptos global storage works like a lookup table. The key is a pair: an account address and a resource type. The value is the resource. To find some data you say whose account it is under and which type you want.",
        "Because the type is part of the key, an account can hold at most one resource of each type. If a user needs many items, store one resource that contains a collection, such as a vector or a table. Reading from storage always names the address explicitly, so it is clear whose data a function touches.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::counter {
    struct Counter has key { value: u64 }

    #[view]
    public fun get(owner: address): u64 acquires Counter {
        // Look up the Counter stored under the owner address
        borrow_global<Counter>(owner).value
    }
}`,
        caption: "Reading a resource by naming both the account address and the resource type.",
      },
      keyPoints: [
        "Storage is keyed by address and resource type.",
        "One account holds at most one resource of a given type.",
      ],
    },
    {
      title: "move_to, borrow_global and exists",
      explain: [
        "Three built-in operations cover most storage work. move_to places a resource under the account of a signer, and aborts if one of that type is already there. exists checks whether an address holds a resource of a type.",
        "borrow_global gives a read-only reference to a stored resource, and borrow_global_mut gives one you can change. Both abort if nothing is stored. A function that borrows a resource lists the type after the acquires keyword. These operations work only on types declared in the same module.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::counter {
    use std::signer;

    struct Counter has key { value: u64 }

    public entry fun increment(account: &signer) acquires Counter {
        let addr = signer::address_of(account);
        if (!exists<Counter>(addr)) {
            move_to(account, Counter { value: 0 });
        };
        let counter = borrow_global_mut<Counter>(addr);
        counter.value = counter.value + 1;
    }
}`,
        caption: "The function creates the caller's Counter if it is missing, then borrows it and adds one.",
      },
      keyPoints: [
        "move_to stores, exists checks, borrow_global reads, borrow_global_mut changes.",
        "Check exists first to avoid an abort on a missing resource.",
      ],
    },
    {
      title: "Parallel execution with Block-STM",
      explain: [
        "Block-STM is the engine Aptos uses to run the transactions of a block in parallel. It does not ask transactions to declare what they will touch. It runs many at once, records what each one read and wrote, and checks afterwards for conflicts.",
        "If one transaction read data that an earlier one changed, it is run again. The final result is always the same as running them one by one in order. For developers this is automatic, but design still matters. If every transaction writes to the same resource, such as one global counter, they all conflict and little can run in parallel.",
      ],
      keyPoints: [
        "Block-STM runs transactions optimistically in parallel and re-runs conflicts.",
        "Results match sequential execution in block order.",
        "Avoid a single resource that every transaction must write to.",
      ],
    },
    {
      title: "Gas, APT and octas",
      explain: [
        "APT is the native coin of Aptos and pays transaction fees. Its smallest unit is the octa, and 1 APT equals 100,000,000 octas, which is eight decimal places.",
        "Each transaction uses gas units according to the computation and storage it needs. You set a gas unit price in octas and a maximum number of gas units. The fee is the units used multiplied by the price, and the maximum caps what you can be charged. If the limit is too low, the transaction fails and you still pay for the work done.",
      ],
      example: {
        lang: "Bash",
        code: `# Call a function with an explicit gas price and gas limit
aptos move run \\
  --function-id default::counter::increment \\
  --gas-unit-price 100 \\
  --max-gas 2000

# Highest possible fee: 2000 units x 100 octas = 200,000 octas = 0.002 APT`,
        caption: "The gas price and the gas limit together set the maximum fee for a transaction.",
      },
      keyPoints: [
        "1 APT = 100,000,000 octas.",
        "Fee = gas units used x gas unit price, capped by the maximum gas amount.",
      ],
    },
  ],
  "eco-aptos-mod-3": [
    {
      title: "Package layout and Move.toml",
      explain: [
        "A Move package is a folder with a Move.toml file and a sources folder. Move.toml is the manifest. It gives the package name and version, declares named addresses and lists dependencies such as the Aptos framework, the standard library of on-chain modules.",
        "A named address set to an underscore is left open, to be supplied on the command line when you compile or publish. The CLI can generate this layout for you. Your module files, ending in .move, go in sources, and tests can sit beside the code or in a tests folder.",
      ],
      example: {
        lang: "TOML",
        code: `# Created by: aptos move init --name counter
[package]
name = "counter"
version = "1.0.0"

[addresses]
my_addr = "_"

[dependencies.AptosFramework]
git = "https://github.com/aptos-labs/aptos-framework.git"
rev = "mainnet"
subdir = "aptos-framework"`,
        caption: "A Move.toml with a package name, an open named address and the Aptos framework dependency.",
      },
      keyPoints: [
        "Move.toml names the package, its addresses and its dependencies.",
        "Source files live in the sources folder.",
      ],
    },
    {
      title: "Compiling with aptos move compile",
      explain: [
        "Compiling turns your Move source into bytecode and checks it along the way. The compiler reports type errors, misuse of resources and missing abilities before anything reaches the chain.",
        "If Move.toml leaves a named address open, you provide it with the named-addresses option. You can give a real address or the name of a CLI profile such as default, which stands for that profile's account. The first compile downloads dependencies, so it takes longer. Compile often: the error messages are much easier to act on than a failed transaction.",
      ],
      example: {
        lang: "Bash",
        code: `# Compile, binding my_addr to the account of the default profile.
# Compiled bytecode is written to the build/ folder.
aptos move compile --named-addresses my_addr=default`,
        caption: "The compile command fills in the named address and builds the package.",
      },
      keyPoints: [
        "aptos move compile checks and builds the package.",
        "Open named addresses are supplied with the named-addresses option.",
      ],
    },
    {
      title: "Testing with aptos move test",
      explain: [
        "Move unit tests are functions marked with the test attribute. They run locally inside the Move VM, quickly and without fees. The attribute can also create signer values for chosen addresses, so a test can act as any account.",
        "Use assert to check results, with an error code that identifies a failing check. A test can be marked as expected to fail, which is how you confirm that a bad call aborts. Test both the normal path and the paths that should be refused.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::counter_tests {
    use std::signer;
    use my_addr::counter;

    #[test(user = @0x123)]
    fun increments_twice(user: &signer) {
        counter::increment(user);
        counter::increment(user);
        assert!(counter::get(signer::address_of(user)) == 2, 0);
    }
}

// Run with: aptos move test --named-addresses my_addr=default`,
        caption: "A unit test receives a signer for a made-up address and checks the stored value.",
      },
      keyPoints: [
        "Tests run locally and cost nothing.",
        "The test attribute can supply signers for any address.",
      ],
    },
    {
      title: "Publishing and upgrade policies",
      explain: [
        "Publishing sends your compiled package to the network in a transaction and stores its modules under your account. From then on anyone can call its public functions.",
        "Aptos lets you publish a new version to the same address, within limits set by the upgrade policy in Move.toml. The compatible policy, which is the default, allows upgrades that keep existing public functions and stored struct layouts working. The immutable policy forbids any further upgrade. A policy can be made stricter later but not looser. Remember that whoever controls the publishing account controls upgrades.",
      ],
      example: {
        lang: "Bash",
        code: `# Publish the package under the default profile's account
aptos move publish --named-addresses my_addr=default

# To forbid all future upgrades, set this in Move.toml before publishing:
#   [package]
#   upgrade_policy = "immutable"`,
        caption: "The publish command deploys the package, and the upgrade policy is chosen in Move.toml.",
      },
      keyPoints: [
        "Modules are published under your account address.",
        "Compatible upgrades cannot break existing functions or data layouts; immutable allows none.",
      ],
    },
  ],
  "eco-aptos-mod-4": [
    {
      title: "Checking the signer's address",
      explain: [
        "A signer value proves that an account approved the transaction. It does not prove that the account is the one allowed to do something. Any account can sign and call a public entry function.",
        "For admin actions, get the signer's address and compare it with the address you expect, then abort with an error code if it differs. For user actions, use the signer's own address to find their data. Do not take the address as a separate argument, because a caller could then name someone else's account.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::config {
    use std::signer;

    const E_NOT_ADMIN: u64 = 1;

    struct Config has key { fee: u64 }

    public entry fun set_fee(admin: &signer, fee: u64) acquires Config {
        // Only the account that published this module may call this
        assert!(signer::address_of(admin) == @my_addr, E_NOT_ADMIN);
        borrow_global_mut<Config>(@my_addr).fee = fee;
    }
}`,
        caption: "The function aborts unless the signer is the admin account.",
      },
      keyPoints: [
        "Having a signer does not make the caller an admin.",
        "Compare the signer's address with the one you expect.",
      ],
    },
    {
      title: "Public functions that expose too much",
      explain: [
        "A public function can be called by any other module on chain. An entry function can be called directly by a transaction. A function with neither keyword is private to its module.",
        "A common mistake is marking a helper as public when it performs something sensitive, such as minting tokens or changing a balance without checks. Another module can then call it and skip the checks you placed in your entry functions. Keep functions private by default. Make one public only when outside code needs it, and put the permission checks inside it.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::points {
    use std::signer;
    struct Points has key { amount: u64 }
    // Private: only code in this module can add points
    fun add(addr: address, n: u64) acquires Points {
        let p = borrow_global_mut<Points>(addr);
        p.amount = p.amount + n;
    }

    // The public entry point decides who gets points, and how many
    public entry fun claim_daily(user: &signer) acquires Points {
        add(signer::address_of(user), 10);
    }
}`,
        caption: "The sensitive helper stays private, and only a controlled entry function is exposed.",
      },
      keyPoints: [
        "Public means callable by any module, not just yours.",
        "Keep sensitive helpers private and check permissions in what you expose.",
      ],
    },
    {
      title: "Arithmetic that aborts",
      explain: [
        "Move checks integer arithmetic at run time. If an addition or multiplication goes past the largest value of its type, a subtraction goes below zero, or you divide by zero, the transaction aborts and all its changes are undone. Numbers never wrap around silently.",
        "This protects balances, but an abort is still a failure you should plan for. If a calculation can abort for some inputs, a function may become impossible to call, which can lock funds. Check inputs first and abort with your own clear error code. Do multiplication in a wider type when the result might not fit.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::math {
    const E_INSUFFICIENT: u64 = 1;
    public fun sub_checked(balance: u64, amount: u64): u64 {
        // Without this check the subtraction would still abort,
        // but with a generic arithmetic error.
        assert!(balance >= amount, E_INSUFFICIENT);
        balance - amount
    }

    public fun mul_div(a: u64, b: u64, c: u64): u64 {
        // Multiply in u128 so the intermediate value fits
        (((a as u128) * (b as u128) / (c as u128)) as u64)
    }
}`,
        caption: "An explicit check gives a clear error, and a wider type avoids overflow in the middle of a calculation.",
      },
      keyPoints: [
        "Overflow, underflow and division by zero abort the transaction.",
        "Validate inputs so aborts are intended and clearly reported.",
      ],
    },
    {
      title: "Stating rules with the Move Prover",
      explain: [
        "The Move Prover is a tool for formal verification. That means proving with mathematics that code obeys a rule for every possible input, where a test only checks the inputs you thought of.",
        "You write rules in spec blocks next to your functions. A rule might say what a function guarantees when it returns, or under which conditions it aborts. Running the prover then either confirms the rules or shows a counterexample. It takes more effort than testing, so teams use it on the most valuable code, such as token accounting.",
      ],
      example: {
        lang: "Move",
        code: `module my_addr::math {
    public fun max(a: u64, b: u64): u64 {
        if (a >= b) a else b
    }

    spec max {
        // The result is never smaller than either input
        ensures result >= a && result >= b;
        // and it is always one of the two inputs
        ensures result == a || result == b;
    }
}

// Check with: aptos move prove --named-addresses my_addr=default`,
        caption: "A spec block states what the function guarantees, and the prover checks it for all inputs.",
      },
      keyPoints: [
        "Spec blocks describe what code must always do.",
        "The prover checks every possible input, not a sample.",
      ],
    },
  ],
};
