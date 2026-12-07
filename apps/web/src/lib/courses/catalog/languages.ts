import type { AcademyCourse } from "../../academy";

export const LANGUAGE_COURSES: readonly AcademyCourse[] = [
  {
    slug: "complete-solidity-2",
    title: "Complete Solidity – 2",
    trackType: "language",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Intermediate → Advanced",
    estimatedHours: 16,
    prerequisites: ["complete-solidity-1"],
    description:
      "The next step after Complete Solidity – 1. Learn how storage and gas really work, then build tokens, upgradeable contracts, signature checks and DeFi parts, and learn to defend them.",
    modules: [
      {
        id: "sol2-mod-1",
        title: "Module 1: Storage Layout & Gas",
        summary: "See how Solidity places variables into storage slots and why that decides what a function costs.",
        lessons: [
          "Storage slots and variable packing",
          "Where mappings and dynamic arrays live",
          "Storage, memory and calldata costs",
          "Constants, immutables and bitmaps",
        ],
        challengeSlugs: [
          "bitmap-whitelist-registry",
          "swap-and-pop-address-set",
          "erc7201-namespaced-storage",
          "assembly-memory-keccak-library",
        ],
        quiz: {
          prompt: "Two `uint128` state variables are declared one after the other. How are they stored?",
          options: [
            "Each one always gets its own 32-byte slot",
            "They are packed together into a single 32-byte slot",
            "They are kept in memory and lost after the call",
          ],
          correctIndex: 1,
          explanation:
            "A storage slot holds 32 bytes. Solidity packs neighbouring small variables into one slot when they fit, which saves gas when both are read or written together.",
        },
      },
      {
        id: "sol2-mod-2",
        title: "Module 2: Token Standards in Depth",
        summary: "Go past the basics of ERC-20 and ERC-721 and learn the rules that wallets and other contracts rely on.",
        lessons: [
          "ERC-20 allowances, minting caps and burning",
          "ERC-721 safe transfers and receiver checks",
          "ERC-4626 vaults: shares versus assets",
          "Tokens that do not follow the standard exactly",
        ],
        challengeSlugs: [
          "capped-mintable-erc20",
          "burnable-erc20-burn-from",
          "erc721-safe-transfer-receiver",
          "erc4626-tokenized-vault",
        ],
        quiz: {
          prompt: "What extra step does ERC-721 `safeTransferFrom` do compared with `transferFrom`?",
          options: [
            "If the receiver is a contract, it calls `onERC721Received` and reverts unless the right value comes back",
            "It charges a royalty to the sender",
            "It burns the token if the receiver has no ETH",
          ],
          correctIndex: 0,
          explanation:
            "The receiver check stops NFTs from being sent to contracts that cannot handle them, where they would be stuck forever.",
        },
      },
      {
        id: "sol2-mod-3",
        title: "Module 3: Proxies & Upgradeability",
        summary: "Learn how a proxy lets you change contract logic while keeping the same address and data.",
        lessons: [
          "How delegatecall works",
          "Transparent, UUPS and beacon proxies",
          "Initializers instead of constructors",
          "Keeping storage layouts compatible",
        ],
        challengeSlugs: [
          "transparent-upgradeable-proxy",
          "uups-upgrade-auth-guard",
          "upgradeable-beacon-proxy",
          "delegatecall-storage-collision",
        ],
        quiz: {
          prompt: "A proxy uses `delegatecall` to run a function in its implementation contract. Whose storage is read and written?",
          options: [
            "The implementation contract's storage",
            "A temporary storage area that is cleared after the call",
            "The proxy's storage",
          ],
          correctIndex: 2,
          explanation:
            "`delegatecall` runs the other contract's code inside the caller's context. That is why the proxy keeps the data and the implementation can be swapped.",
        },
      },
      {
        id: "sol2-mod-4",
        title: "Module 4: Signatures, EIP-712 & Permit",
        summary: "Verify messages signed off-chain so users can approve actions without sending a transaction themselves.",
        lessons: [
          "ECDSA signatures and ecrecover",
          "EIP-712 typed data and domain separators",
          "Permit: token approvals by signature",
          "Nonces, deadlines and replay protection",
        ],
        challengeSlugs: [
          "eip712-typed-data-verifier",
          "permit-deadline-bypass",
          "signature-replay-escrow",
          "ecrecover-zero-address-signer",
        ],
        quiz: {
          prompt: "Why does a signed message usually include a nonce that the contract tracks?",
          options: [
            "To make the signature shorter",
            "So the same signature cannot be used a second time",
            "To hide the signer's address",
          ],
          correctIndex: 1,
          explanation:
            "A signature stays valid forever unless the contract marks it as used. A nonce that increases after each use blocks replay.",
        },
      },
      {
        id: "sol2-mod-5",
        title: "Module 5: DeFi Building Blocks",
        summary: "Build the small parts that most DeFi apps are made of: swaps, staking rewards, lending and price feeds.",
        lessons: [
          "Constant-product swaps",
          "Staking rewards with reward-per-token",
          "Collateral and loan-to-value limits",
          "Reading price oracles safely",
        ],
        challengeSlugs: [
          "constant-product-amm",
          "reward-per-token-staking",
          "collateralized-lending-ltv",
          "chainlink-feed-staleness-checks",
        ],
        quiz: {
          prompt: "A constant-product pool holds token X and token Y. Ignoring fees, what rule does a swap keep true?",
          options: [
            "x + y stays the same",
            "x / y stays the same",
            "x * y stays the same",
          ],
          correctIndex: 2,
          explanation:
            "The product of the two reserves is held constant, so taking one token out means putting enough of the other in. This is what sets the price.",
        },
      },
      {
        id: "sol2-mod-6",
        title: "Module 6: Security",
        summary: "Study the bugs that have cost real projects money and the habits that prevent them.",
        lessons: [
          "Reentrancy and checks-effects-interactions",
          "Access control mistakes",
          "Price manipulation",
          "Denial of service and pull payments",
        ],
        challengeSlugs: [
          "reentrancy-vault-defense",
          "cross-function-reentrancy",
          "spot-oracle-manipulation",
          "dos-push-payment-pull",
        ],
        quiz: {
          prompt: "What does the checks-effects-interactions pattern tell you to do?",
          options: [
            "Check inputs, update your own state, and only then call other contracts",
            "Call other contracts first so you know they work, then update state",
            "Put every external call inside a loop",
          ],
          correctIndex: 0,
          explanation:
            "If your state is already updated before the external call, a contract that calls back in sees correct balances and cannot withdraw twice.",
        },
      },
    ],
  },
  {
    slug: "complete-move",
    title: "Complete Move",
    trackType: "language",
    ecosystemId: "aptos",
    language: "Move",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Move, the language used on Aptos and Sui. Move treats assets as values that cannot be copied or lost by accident.",
    modules: [
      {
        id: "move-mod-1",
        title: "Module 1: Move Basics & Types",
        summary: "Write your first module and learn the types and abilities that every Move struct uses.",
        lessons: [
          "Modules, functions and constants",
          "Integers, bool, address and vector",
          "Structs and the four abilities: copy, drop, store, key",
          "Ownership: moving and borrowing values",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "A struct is declared with no `copy` and no `drop` ability. What does that mean?",
          options: [
            "It can be used only inside tests",
            "It cannot be duplicated or silently thrown away, so it must be explicitly stored or unpacked",
            "It is deleted automatically at the end of every function",
          ],
          correctIndex: 1,
          explanation:
            "Abilities control what code may do with a value. Leaving out `copy` and `drop` is how Move makes a struct behave like a real asset.",
        },
      },
      {
        id: "move-mod-2",
        title: "Module 2: State & Functions",
        summary: "Store data on-chain and write the functions users call, on both Aptos and Sui.",
        lessons: [
          "Entry functions and the signer",
          "Aptos: resources stored under accounts",
          "Sui: objects with a unique ID",
          "Aborting with error codes",
        ],
        challengeSlugs: ["hello-first-contract-aptos"],
        quiz: {
          prompt: "In Aptos Move, what does receiving a `&signer` argument tell your function?",
          options: [
            "That the account behind it approved this transaction",
            "That the caller has paid extra gas",
            "That the function is read-only",
          ],
          correctIndex: 0,
          explanation:
            "A signer value can only come from the transaction itself, so it is proof of who authorised the call.",
        },
      },
      {
        id: "move-mod-3",
        title: "Module 3: Patterns & Standards",
        summary: "Use the common Move patterns for permissions and tokens.",
        lessons: [
          "Generics and type parameters",
          "The capability pattern for permissions",
          "Coins and fungible assets on Aptos and Sui",
          "Emitting events",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is a capability in Move?",
          options: [
            "A setting that raises the gas limit",
            "A built-in keyword that makes a function public",
            "A value that proves the holder is allowed to do something, such as mint",
          ],
          correctIndex: 2,
          explanation:
            "A function can require a capability as an argument. Only whoever holds that value can call it, so permission follows the value.",
        },
      },
      {
        id: "move-mod-4",
        title: "Module 4: Testing & Security",
        summary: "Test Move code with the built-in test tools and avoid the mistakes Move does not catch for you.",
        lessons: [
          "Unit tests with #[test] and #[expected_failure]",
          "Running aptos move test and sui move test",
          "Checking who the caller is",
          "Keeping capabilities from leaking",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does marking a test with `#[expected_failure]` do?",
          options: [
            "It skips the test",
            "It makes the test pass only if the code aborts",
            "It hides the test from the compiler",
          ],
          correctIndex: 1,
          explanation:
            "Use it to prove that bad input is rejected. The test fails if the code runs to the end without aborting.",
        },
      },
    ],
  },
  {
    slug: "complete-rust",
    title: "Complete Rust for Smart Contracts",
    trackType: "language",
    ecosystemId: "solana",
    language: "Rust",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 14,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn the Rust you need to write smart contracts. The course covers Solana with Anchor, Stellar Soroban, NEAR and CosmWasm.",
    modules: [
      {
        id: "rust-mod-1",
        title: "Module 1: Rust Basics & Types",
        summary: "Learn the core Rust ideas that every contract framework builds on.",
        lessons: [
          "Variables, integers and strings",
          "Ownership and borrowing",
          "Structs and enums",
          "Handling errors with Result and Option",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "You pass a `String` to a function by value (not by reference). What happens to the original variable?",
          options: [
            "It can no longer be used, because ownership moved to the function",
            "It still works, because Rust copies every value",
            "It becomes zero",
          ],
          correctIndex: 0,
          explanation:
            "Each value has one owner. Passing it by value moves ownership. Pass a reference (`&value`) if you only want to lend it.",
        },
      },
      {
        id: "rust-mod-2",
        title: "Module 2: State & Functions",
        summary: "See how each chain lets a Rust contract store data and expose functions.",
        lessons: [
          "Solana: programs, accounts and Anchor",
          "Soroban: contract functions and storage",
          "NEAR: contract state and methods",
          "CosmWasm: instantiate, execute and query",
        ],
        challengeSlugs: ["hello-first-contract-solana"],
        quiz: {
          prompt: "Where does a Solana program keep its data?",
          options: [
            "Inside the program's own code",
            "In the user's wallet app",
            "In separate accounts that are passed into each instruction",
          ],
          correctIndex: 2,
          explanation:
            "Solana programs hold no state themselves. Data lives in accounts that the program owns, and each call must list the accounts it uses.",
        },
      },
      {
        id: "rust-mod-3",
        title: "Module 3: Patterns & Standards",
        summary: "Learn the patterns you will meet in almost every Rust contract.",
        lessons: [
          "Solana: program derived addresses and calling other programs",
          "Soroban: require_auth and the token interface",
          "CosmWasm: messages and the cw20 token",
          "Storing collections of data",
        ],
        challengeSlugs: ["hello-first-contract-stellar"],
        quiz: {
          prompt: "What is special about a Solana program derived address (PDA)?",
          options: [
            "It is a normal wallet with a public and private key",
            "It has no private key, and only the program that derived it can sign for it",
            "It can only hold NFTs",
          ],
          correctIndex: 1,
          explanation:
            "A PDA is computed from seeds and a program ID. Because no private key exists, the program is the only thing that can authorise actions for it.",
        },
      },
      {
        id: "rust-mod-4",
        title: "Module 4: Testing & Security",
        summary: "Test contracts with each chain's tools and write arithmetic and checks that hold up.",
        lessons: [
          "Unit tests with cargo test",
          "Anchor tests, cw-multi-test and near-workspaces",
          "Checked arithmetic",
          "Checking signers and account owners",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why do contract authors use `checked_add` instead of `+` for token amounts?",
          options: [
            "It runs faster",
            "It works on strings as well as numbers",
            "It returns `None` on overflow instead of risking a silent wrap-around",
          ],
          correctIndex: 2,
          explanation:
            "In a release build Rust integers wrap on overflow unless overflow checks are turned on. `checked_add` makes the overflow case explicit so you can return an error.",
        },
      },
    ],
  },
  {
    slug: "complete-vyper",
    title: "Complete Vyper",
    trackType: "language",
    ecosystemId: "ethereum-evm",
    language: "Vyper",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Vyper, a Python-like language for the EVM. It has fewer features than Solidity on purpose, so contracts are easier to read and review.",
    modules: [
      {
        id: "vyper-mod-1",
        title: "Module 1: Vyper Basics & Types",
        summary: "Get used to Vyper's Python-style syntax and its fixed-size types.",
        lessons: [
          "File layout and the version pragma",
          "Integers, bool, address and bytes32",
          "Bounded strings and DynArray",
          "Constants and immutables",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does the type `DynArray[uint256, 10]` mean?",
          options: [
            "A list of exactly 10 numbers",
            "A list of numbers that can grow to at most 10 items",
            "A list with no size limit",
          ],
          correctIndex: 1,
          explanation:
            "Vyper lists and strings always declare a maximum size. This keeps gas use predictable.",
        },
      },
      {
        id: "vyper-mod-2",
        title: "Module 2: State & Functions",
        summary: "Declare storage, write functions and control who can call them.",
        lessons: [
          "Storage variables and self",
          "The @external, @internal, @view and @payable decorators",
          "The constructor: __init__",
          "Events and the log statement",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How does a Vyper function read a storage variable called `owner`?",
          options: ["`self.owner`", "`storage.owner`", "`this->owner`"],
          correctIndex: 0,
          explanation:
            "Storage variables are reached through `self`. This makes it clear in the code when a function touches contract storage.",
        },
      },
      {
        id: "vyper-mod-3",
        title: "Module 3: Patterns & Standards",
        summary: "Call other contracts, build a token and reuse code without inheritance.",
        lessons: [
          "Interfaces and external calls",
          "Writing an ERC-20 in Vyper",
          "Reusing code with modules",
          "What Vyper leaves out and why",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Which Solidity features does Vyper deliberately not have?",
          options: [
            "Events and mappings",
            "Integers and addresses",
            "Class inheritance and function modifiers",
          ],
          correctIndex: 2,
          explanation:
            "Inheritance and modifiers can hide logic in other files. Vyper leaves them out so a reader can follow a function from top to bottom.",
        },
      },
      {
        id: "vyper-mod-4",
        title: "Module 4: Testing & Security",
        summary: "Test Vyper contracts from Python and use the safety features built into the language.",
        lessons: [
          "Testing with Titanoboa and pytest",
          "Built-in overflow and bounds checks",
          "The @nonreentrant decorator",
          "Choosing and pinning a compiler version",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does the `@nonreentrant` decorator do?",
          options: [
            "It makes a function free to call",
            "It blocks a function from being entered again while a guarded call is still running",
            "It stops the contract from receiving ETH",
          ],
          correctIndex: 1,
          explanation:
            "The decorator uses a lock. If an external contract calls back into a guarded function before the first call ends, the call reverts.",
        },
      },
    ],
  },
  {
    slug: "complete-cairo",
    title: "Complete Cairo",
    trackType: "language",
    ecosystemId: "starknet",
    language: "Cairo",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Cairo, the language for Starknet contracts. Cairo programs can be proven correct with a STARK proof, which is how Starknet scales.",
    modules: [
      {
        id: "cairo-mod-1",
        title: "Module 1: Cairo Basics & Types",
        summary: "Learn Cairo's syntax and its number types, starting with the field element.",
        lessons: [
          "Variables, mutability and functions",
          "felt252 and the integer types",
          "Structs, enums and pattern matching",
          "Ownership and snapshots",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How does `felt252` differ from an integer type like `u128` when a result gets too large?",
          options: [
            "`felt252` wraps around a large prime number, while `u128` panics on overflow",
            "Both panic on overflow",
            "`felt252` is automatically converted into a string",
          ],
          correctIndex: 0,
          explanation:
            "A felt is a field element, so its arithmetic wraps silently. Use the integer types for amounts and counters so overflow stops the transaction.",
        },
      },
      {
        id: "cairo-mod-2",
        title: "Module 2: State & Functions",
        summary: "Write a Starknet contract with storage and with functions that read and write it.",
        lessons: [
          "The #[starknet::contract] module",
          "The Storage struct and maps",
          "Read functions versus write functions",
          "Finding the caller with get_caller_address",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "A contract function takes `self: @ContractState`. What does that tell you?",
          options: [
            "It can change storage",
            "It can only be called by the owner",
            "It can read storage but not change it",
          ],
          correctIndex: 2,
          explanation:
            "`@` means a read-only snapshot. Functions that write take `ref self: ContractState` instead.",
        },
      },
      {
        id: "cairo-mod-3",
        title: "Module 3: Patterns & Standards",
        summary: "Define interfaces, call other contracts and reuse audited building blocks.",
        lessons: [
          "Interfaces with #[starknet::interface]",
          "Calling other contracts with dispatchers",
          "Events",
          "Reusing code with components",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is a dispatcher used for in a Starknet contract?",
          options: [
            "Paying transaction fees",
            "Calling functions on another contract through its interface",
            "Compiling Cairo code",
          ],
          correctIndex: 1,
          explanation:
            "The compiler generates a dispatcher from an interface. You give it a contract address and then call that contract's functions like normal methods.",
        },
      },
      {
        id: "cairo-mod-4",
        title: "Module 4: Testing & Security",
        summary: "Build and test with Scarb and Starknet Foundry, and avoid the common Cairo mistakes.",
        lessons: [
          "Building with Scarb",
          "Testing with snforge",
          "Access control checks",
          "Messages from Ethereum and L1 handlers",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "A function marked `#[l1_handler]` receives messages sent from Ethereum. What must it check?",
          options: [
            "That the `from_address` is the Ethereum contract it expects",
            "That the message was sent on a weekday",
            "Nothing, because only the owner can send L1 messages",
          ],
          correctIndex: 0,
          explanation:
            "Any Ethereum contract can send a message to your handler. Checking `from_address` is the only way to know the message came from your own bridge contract.",
        },
      },
    ],
  },
  {
    slug: "complete-typescript-near",
    title: "Complete TypeScript for NEAR",
    trackType: "language",
    ecosystemId: "near",
    language: "TypeScript",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Write NEAR smart contracts in TypeScript with near-sdk-js. Every module has challenges that run your code and check it.",
    modules: [
      {
        id: "tsnear-mod-1",
        title: "Module 1: TypeScript Basics & Types",
        summary: "Learn the TypeScript you need for contracts and write your first contract class.",
        lessons: [
          "Types, classes and methods",
          "A contract class with @NearBindgen",
          "Using bigint for token amounts",
        ],
        challengeSlugs: [
          "near-first-variable-storage",
          "near-simple-calculator-functions",
          "near-status-message",
        ],
        quiz: {
          prompt: "Why are NEAR token amounts handled as `bigint` instead of `number`?",
          options: [
            "`bigint` uses less storage",
            "`number` cannot be used inside a class",
            "`number` loses precision on very large integers, and amounts are counted in tiny units",
          ],
          correctIndex: 2,
          explanation:
            "1 NEAR is 10^24 yoctoNEAR. A JavaScript `number` is only exact up to about 9 * 10^15, so large amounts would be rounded.",
        },
      },
      {
        id: "tsnear-mod-2",
        title: "Module 2: State & Functions",
        summary: "Store data in the contract and expose methods that read and change it.",
        lessons: [
          "@view and @call methods",
          "Setting up state with @initialize",
          "Who is calling: predecessorAccountId",
          "Collections: LookupMap, UnorderedMap and Vector",
        ],
        challengeSlugs: [
          "near-counter-contract",
          "near-guestbook",
          "near-profile-registry",
          "near-donation-ledger",
        ],
        quiz: {
          prompt: "What is true about a method marked `@view`?",
          options: [
            "It can read state but not change it, and can be called without a transaction",
            "It can change state as long as the caller pays a deposit",
            "It runs only once, when the contract is deployed",
          ],
          correctIndex: 0,
          explanation:
            "View methods are read-only, so anyone can call them for free. Use `@call` for methods that write.",
        },
      },
      {
        id: "tsnear-mod-3",
        title: "Module 3: Patterns & Standards",
        summary: "Build tokens and registries the way NEAR standards describe them.",
        lessons: [
          "Fungible tokens (NEP-141)",
          "NFTs (NEP-171)",
          "Storage registration and deposits",
          "Returning long lists page by page",
        ],
        challengeSlugs: [
          "near-nep141-ft",
          "near-minimal-nft",
          "near-storage-registration",
          "near-paginated-registry",
        ],
        quiz: {
          prompt: "Why do NEAR contracts return long lists with `from_index` and `limit` parameters?",
          options: [
            "To hide data from other users",
            "Each call has a gas limit, so reading everything at once can fail as the list grows",
            "Because TypeScript arrays cannot hold more than 100 items",
          ],
          correctIndex: 1,
          explanation:
            "Reading every item costs gas for each one. Returning a page at a time keeps each call small no matter how big the list gets.",
        },
      },
      {
        id: "tsnear-mod-4",
        title: "Module 4: Testing & Security",
        summary: "Test contracts in a sandbox and fix the bugs that are specific to NEAR.",
        lessons: [
          "Testing with near-workspaces",
          "Predecessor versus signer",
          "Callbacks and undoing state after a failed call",
          "Roles and pausing",
        ],
        challengeSlugs: [
          "near-signer-predecessor-bypass",
          "near-callback-rollback-guard",
          "near-fee-recipient-takeover",
          "near-pausable-roles",
        ],
        quiz: {
          prompt: "Your contract updates a balance and then calls another contract, which fails. What happens to your balance update?",
          options: [
            "It is undone automatically",
            "The whole chain stops until you fix it",
            "It stays, so your callback must undo it",
          ],
          correctIndex: 2,
          explanation:
            "Calls between NEAR contracts run in later, separate steps. A failure in the other contract does not roll back what yours already saved.",
        },
      },
    ],
  },
];
