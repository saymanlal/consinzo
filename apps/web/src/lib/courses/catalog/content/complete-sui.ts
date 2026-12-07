import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-sui-mod-1": [
    {
      title: "Everything is an object",
      explain: [
        "On Sui, on-chain state is made of objects. A coin, an NFT, a game item and even a published code package are all objects. There is no single contract storage area where a contract keeps everyone's balances.",
        "In Move, the language Sui uses, an object is a struct with the key ability whose first field is an id of type UID. An ability is a permission attached to a type. Functions receive objects as arguments, change them, and hand them on. This makes it clear what a transaction can touch and who is allowed to use it.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::sword {
    public struct Sword has key, store {
        id: UID,
        strength: u64,
    }

    public fun forge(strength: u64, ctx: &mut TxContext): Sword {
        Sword { id: object::new(ctx), strength }
    }
}`,
        caption: "A struct with the key ability and a UID field becomes an on-chain object when created.",
      },
      keyPoints: [
        "All Sui state is stored as objects.",
        "An object is a Move struct with the key ability and a UID as its first field.",
      ],
    },
    {
      title: "Object IDs",
      explain: [
        "Every object has a unique ID, a 32-byte value written as hex. It is created with the object and never changes. Two objects never share an ID. You use it to look an object up and to pass the object to a transaction.",
        "Each object also has a version number that goes up every time a transaction changes it. The ID tells you which object; the version tells you which state of that object. Explorers and the CLI let you inspect any object by its ID.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::ticket {
    public struct Ticket has key {
        id: UID,
    }

    // Returns the unique ID of a ticket
    public fun ticket_id(ticket: &Ticket): ID {
        object::id(ticket)
    }
}`,
        caption: "Reading the permanent ID of an object from inside Move code.",
      },
      keyPoints: [
        "An object ID is unique and permanent.",
        "The version number increases with each change to the object.",
      ],
    },
    {
      title: "Owned, shared and immutable objects",
      explain: [
        "An owned object belongs to one address, and only that address can use it in a transaction. Coins and personal items are usually owned.",
        "A shared object can be used by anyone, so the code must decide what each caller may do. Marketplaces and liquidity pools are shared. An immutable object can never be changed or deleted, and anyone can read it. Published packages are immutable objects. You choose the kind when you first place the object, using a function from the transfer module. A shared or immutable object cannot later become owned.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::kinds {
    public struct Note has key { id: UID }
    public fun make_owned(ctx: &mut TxContext) {
        transfer::transfer(Note { id: object::new(ctx) }, ctx.sender());
    }

    public fun make_shared(ctx: &mut TxContext) {
        transfer::share_object(Note { id: object::new(ctx) });
    }

    public fun make_immutable(ctx: &mut TxContext) {
        transfer::freeze_object(Note { id: object::new(ctx) });
    }
}`,
        caption: "The transfer module function you call decides whether an object is owned, shared or immutable.",
      },
      keyPoints: [
        "Owned: one address. Shared: anyone. Immutable: read-only forever.",
        "Sharing and freezing cannot be undone.",
      ],
    },
    {
      title: "Addresses and the SUI token",
      explain: [
        "A Sui address is a 32-byte value derived from a public key. It identifies who owns objects and who sent a transaction. An address is not an object and stores nothing itself; it simply owns objects.",
        "SUI is the native token. It pays for gas, the fee for running a transaction. Its smallest unit is the MIST, and 1 SUI equals 1,000,000,000 MIST. Your SUI balance is not a single number on chain. It is the sum of the coin objects you own, and you pay gas by handing one of them to the transaction.",
      ],
      example: {
        lang: "Bash",
        code: `# The address the CLI is currently using
sui client active-address

# The SUI coin objects that address owns, with balances in MIST
sui client gas`,
        caption: "The CLI shows your address and the individual coin objects that make up your SUI balance.",
      },
      keyPoints: [
        "Addresses own objects; they hold no data themselves.",
        "1 SUI = 1,000,000,000 MIST.",
        "A SUI balance is the total of the coin objects you own.",
      ],
    },
  ],
  "eco-sui-mod-2": [
    {
      title: "Objects are stored by ID",
      explain: [
        "Sui's global storage is a map from object ID to object. There is no storage area that belongs to a package. A package only defines types and functions; the objects of those types are stored on their own under their IDs.",
        "A transaction names the objects it needs by ID, and the function receives them as arguments. A reference marked mutable lets the function change the object. Taking the object by value lets it move or destroy the object. For large collections, Sui offers types such as Table that store each entry as a separate piece under a parent object.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::counter {
    public struct Counter has key {
        id: UID,
        value: u64,
    }

    // The caller passes the Counter object by its ID in the transaction
    public fun increment(counter: &mut Counter) {
        counter.value = counter.value + 1;
    }
    public fun value(counter: &Counter): u64 {
        counter.value
    }
}`,
        caption: "Functions do not look data up; the objects they work on are passed in as arguments.",
      },
      keyPoints: [
        "Storage is a map from object ID to object, not per-contract state.",
        "Transactions list the objects they use, and functions receive them as arguments.",
      ],
    },
    {
      title: "The fast path for owned objects",
      explain: [
        "Most blockchains put every transaction into one global order. Sui avoids that work where it can. If a transaction uses only objects owned by the sender, plus immutable ones, nobody else can be competing for those objects.",
        "Such a transaction does not need to be ordered against other users' transactions. Validators check and sign it directly, and it becomes final very quickly. Simple payments and transfers of personal items take this path. Designing your app around owned objects where possible makes it faster and cheaper for users.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::gift {
    public struct Gift has key, store {
        id: UID,
    }

    // Uses only an object the sender owns, so no global ordering is needed
    public fun send(gift: Gift, recipient: address) {
        transfer::public_transfer(gift, recipient);
    }
}`,
        caption: "Transferring an owned object touches no shared state and can take the fast path.",
      },
      keyPoints: [
        "Transactions on owned objects skip global ordering.",
        "Prefer owned objects when users act only on their own things.",
      ],
    },
    {
      title: "Shared objects need ordering",
      explain: [
        "A shared object can be used by many people at once. If two transactions both change it, the result depends on which runs first. The validators must therefore agree on an order through consensus, the process by which they reach the same view.",
        "This takes a little longer than the fast path, and a very busy shared object can become a bottleneck. Use shared objects when different users truly need to work on the same state, such as a trading pool or an auction. Keep the shared part small and put per-user data in owned objects.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::board {
    public struct Board has key {
        id: UID,
        posts: u64,
    }
    fun init(ctx: &mut TxContext) {
        transfer::share_object(Board { id: object::new(ctx), posts: 0 });
    }

    // Anyone can call this, so calls must be ordered by consensus
    public fun post(board: &mut Board) {
        board.posts = board.posts + 1;
    }
}`,
        caption: "A shared counter that any user can change, which requires transactions on it to be ordered.",
      },
      keyPoints: [
        "Changes to shared objects go through consensus.",
        "Keep shared state small to avoid contention.",
      ],
    },
    {
      title: "Gas, storage fees and rebates",
      explain: [
        "A Sui transaction fee has two parts. The computation fee pays for running the code. The storage fee pays up front for keeping new or larger objects on chain.",
        "Storage has a refund. When an object is deleted, most of the storage fee paid for it comes back to the transaction that deleted it. This is the storage rebate, and it rewards cleaning up. You set a gas budget, the maximum you are willing to pay; the transaction fails if it would cost more. Give users a way to delete objects they no longer need.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::note {
    public struct Note has key {
        id: UID,
        text: vector<u8>,
    }

    // Deleting the object returns most of its storage fee as a rebate
    public fun burn(note: Note) {
        let Note { id, text: _ } = note;
        object::delete(id);
    }
}`,
        caption: "Unpacking an object and deleting its UID removes it from storage and triggers the rebate.",
      },
      keyPoints: [
        "Fees cover computation and storage.",
        "Deleting objects refunds most of their storage fee.",
      ],
    },
  ],
  "eco-sui-mod-3": [
    {
      title: "Package layout and Move.toml",
      explain: [
        "A package is the unit of code you publish on Sui. It contains one or more modules, and a module is a group of related types and functions. The CLI creates the folder structure for you.",
        "Source files go in the sources folder and tests in the tests folder. The Move.toml file is the manifest: it names the package, sets the language edition and lists dependencies. Its addresses section gives your package a name used in code. That name is set to 0x0 until the package is published and receives its real address.",
      ],
      example: {
        lang: "Bash",
        code: `sui move new my_pkg

# Creates:
#   my_pkg/Move.toml              package manifest
#   my_pkg/sources/my_pkg.move    module source
#   my_pkg/tests/my_pkg_tests.move
#
# In Move.toml the package address starts as a placeholder:
#   [addresses]
#   my_pkg = "0x0"`,
        caption: "The CLI creates a package with a manifest, a sources folder and a tests folder.",
      },
      keyPoints: [
        "A package holds modules and is published as one unit.",
        "Move.toml defines the name, edition, dependencies and named addresses.",
      ],
    },
    {
      title: "Building with sui move build",
      explain: [
        "Building compiles your Move source into bytecode, the form that is stored and run on chain. It also downloads dependencies and checks your code thoroughly before anything is published.",
        "The Move compiler is strict. It catches type errors, values that are used after being moved, and objects that are created but never stored, transferred or destroyed. Fixing these at build time prevents whole classes of bugs. Run the build often while writing code. The output goes into a build folder that you do not need to commit.",
      ],
      example: {
        lang: "Bash",
        code: `cd my_pkg

# Compile the package and report errors and warnings
sui move build`,
        caption: "One command fetches dependencies, type checks the package and compiles it to bytecode.",
      },
      keyPoints: [
        "sui move build compiles and checks the whole package.",
        "Many mistakes are caught by the compiler before deployment.",
      ],
    },
    {
      title: "Testing with sui move test",
      explain: [
        "Move has unit tests built in. A test is a function marked with the test attribute. It runs locally in the Move virtual machine, with no network and no gas to pay.",
        "Inside a test you call your functions and use assert to check the results. You can mark a test as expected to fail, to confirm that bad input is rejected. For flows that involve several users and transactions, Sui provides a test_scenario module that simulates them. Code marked as test only is left out of the published package.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::math {
    public fun add(a: u64, b: u64): u64 {
        a + b
    }
    #[test]
    fun test_add() {
        assert!(add(2, 3) == 5);
    }

    #[test, expected_failure]
    fun test_overflow_aborts() {
        add(18446744073709551615, 1);
    }
}`,
        caption: "Two unit tests: one checks a result, the other confirms that an overflow aborts.",
      },
      keyPoints: [
        "Tests are Move functions marked with the test attribute.",
        "sui move test runs them locally and for free.",
      ],
    },
    {
      title: "Publishing and the UpgradeCap",
      explain: [
        "Publishing uploads your compiled package to the network. The package becomes an immutable object with its own ID, and that ID is the address others use to call your code. If a module has a function named init, it runs once at this moment.",
        "Published code cannot be edited. To change it you publish an upgrade, which is a new package linked to the old one. Permission to do that is an object called the UpgradeCap, sent to the publisher's address. Whoever owns it controls future versions of your package.",
      ],
      example: {
        lang: "Bash",
        code: `# Publish the package in the current folder
sui client publish

# The output lists the created objects, including:
#   - the package ID
#   - an UpgradeCap object owned by your address

# Later, publish a new version using that capability
sui client upgrade --upgrade-capability <UPGRADE_CAP_ID>`,
        caption: "Publishing creates the package and an UpgradeCap, which is needed for later upgrades.",
      },
      keyPoints: [
        "A published package is immutable and identified by its package ID.",
        "The UpgradeCap object is the permission to publish upgrades.",
      ],
    },
  ],
  "eco-sui-mod-4": [
    {
      title: "Access control on shared objects",
      explain: [
        "Anyone can pass a shared object to any public function that accepts it. Sui does not check who the caller is for you. If a function changes settings or takes funds out of a shared object, it must enforce its own permission rule.",
        "The usual pattern is a capability: a small owned object that represents a right, such as AdminCap. The restricted function takes a reference to it as an argument. Only someone who owns the capability can supply it, so only they can call the function. You can also compare the sender with a stored address.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::shop {
    public struct AdminCap has key { id: UID }

    public struct Shop has key {
        id: UID,
        price: u64,
    }

    // Only the holder of AdminCap can provide it, so only they can call this
    public fun set_price(_: &AdminCap, shop: &mut Shop, price: u64) {
        shop.price = price;
    }
}`,
        caption: "Requiring an AdminCap argument limits who can change the shared Shop object.",
      },
      keyPoints: [
        "Shared objects are open to every caller.",
        "Protect sensitive functions with a capability object or a sender check.",
      ],
    },
    {
      title: "Capability objects that leak",
      explain: [
        "A capability is only as safe as the ways to obtain it. A leak happens when someone who should not have a capability can get one. The classic mistake is a public function that creates and returns a new AdminCap to any caller.",
        "Create capabilities in the init function, which runs once at publish time, and send them to the publisher. Think before giving a capability the store ability, because that lets it be transferred freely and placed inside other objects. Never write a function that hands out a copy or lets a caller mint a new one without a check.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::admin {
    public struct AdminCap has key { id: UID }

    // Runs once when the package is published
    fun init(ctx: &mut TxContext) {
        transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    }

    // Dangerous: anyone could call this and become an admin
    // public fun new_admin(ctx: &mut TxContext): AdminCap {
    //     AdminCap { id: object::new(ctx) }
    // }
}`,
        caption: "The capability is created only in init, and the commented function shows the leak to avoid.",
      },
      keyPoints: [
        "Mint capabilities in init, not in public functions.",
        "Be careful with the store ability on capability types.",
      ],
    },
    {
      title: "Checking that an object is the one you expect",
      explain: [
        "The Move type system guarantees that an argument has the right type. It does not guarantee that it is the right instance. If your app has many pools, each with its own owner capability, a caller might pass the capability for their own pool together with someone else's pool.",
        "Link related objects by ID. Store the pool's ID inside the capability when you create it, and in every restricted function assert that the capability's stored ID matches the pool passed in. Abort with a clear error code when it does not.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::pool {
    const EWrongPool: u64 = 0;

    public struct Pool has key { id: UID, fee: u64 }

    public struct PoolOwnerCap has key { id: UID, pool_id: ID }

    public fun set_fee(cap: &PoolOwnerCap, pool: &mut Pool, fee: u64) {
        // The cap must belong to this exact pool
        assert!(cap.pool_id == object::id(pool), EWrongPool);
        pool.fee = fee;
    }
}`,
        caption: "The function checks that the capability was issued for the specific pool being changed.",
      },
      keyPoints: [
        "A correct type does not prove a correct instance.",
        "Store the related object's ID and assert that it matches.",
      ],
    },
    {
      title: "Looking after the UpgradeCap",
      explain: [
        "The UpgradeCap lets its holder publish a new version of your package. If the key that owns it is stolen, the attacker can ship code that drains users who move to the new version. Users also have to trust whoever holds it.",
        "Do not leave it in a developer's everyday wallet. Move it to a multisig address, which needs several keys to approve a transaction, or to a governance contract. You can also restrict it so that only certain kinds of change are allowed. If the package should never change, make it immutable, which destroys the UpgradeCap permanently.",
      ],
      example: {
        lang: "Move",
        code: `module my_pkg::lock {
    use sui::package::{Self, UpgradeCap};

    // Destroys the capability: the package can never be upgraded again
    public fun make_final(cap: UpgradeCap) {
        package::make_immutable(cap);
    }

    // Or limit future upgrades to adding new code only
    public fun additive_only(cap: &mut UpgradeCap) {
        package::only_additive_upgrades(cap);
    }
}`,
        caption: "The package module can destroy an UpgradeCap or restrict what future upgrades may do.",
      },
      keyPoints: [
        "Whoever holds the UpgradeCap controls future versions of the package.",
        "Keep it in a multisig, restrict it, or destroy it to make the package final.",
      ],
    },
  ],
};
