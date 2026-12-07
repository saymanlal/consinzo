import type { AcademyCourse } from "../../academy";

export const ECOSYSTEM_COURSES: readonly AcademyCourse[] = [
  {
    slug: "complete-ethereum",
    title: "Complete Ethereum",
    trackType: "ecosystem",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 12,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn how Ethereum works from the ground up: accounts, the EVM, gas and fees. Then build, test and deploy contracts with Foundry and learn the main security risks.",
    modules: [
      {
        id: "eco-ethereum-evm-mod-1",
        title: "Module 1: How Ethereum Works",
        summary: "Meet the Ethereum Virtual Machine and the two kinds of account that use it.",
        lessons: [
          "What the EVM is",
          "Wallet accounts and contract accounts",
          "Nonce, balance, code and storage",
          "msg.sender and sending ETH",
        ],
        challengeSlugs: ["owner-gated-storage-box", "eth-tip-jar", "receive-fallback-ether-router"],
        quiz: {
          prompt: "What is the main difference between a wallet account (EOA) and a contract account?",
          options: [
            "A wallet account is controlled by a private key, while a contract account is controlled by its code",
            "Only contract accounts can hold ETH",
            "Wallet accounts are stored off-chain",
          ],
          correctIndex: 0,
          explanation:
            "Both kinds of account have an address and a balance. A contract account also has code and storage, and it acts only when something calls it.",
        },
      },
      {
        id: "eco-ethereum-evm-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Follow a transaction from signing to final state and see what you pay for.",
        lessons: [
          "Contract storage slots",
          "What a transaction contains",
          "Gas, the base fee and the priority fee",
          "Reverts: all or nothing",
        ],
        challengeSlugs: [
          "versioned-key-value-store",
          "time-locked-piggy-bank",
          "unchecked-eth-send-return",
          "multicall-batch-aggregator",
        ],
        quiz: {
          prompt: "A transaction reverts halfway through. What is the result?",
          options: [
            "The changes made before the revert are kept",
            "All of its state changes are undone, but the gas used is still paid",
            "Everything is undone and the gas is refunded in full",
          ],
          correctIndex: 1,
          explanation:
            "A transaction is atomic: it fully succeeds or leaves state untouched. Validators still did the work, so the sender pays for the gas used.",
        },
      },
      {
        id: "eco-ethereum-evm-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Use the Solidity compiler and Foundry to take a contract from source code to a live address.",
        lessons: [
          "Compiling with solc",
          "Writing tests with forge",
          "Running a local chain with anvil",
          "Deploying with CREATE and CREATE2",
        ],
        challengeSlugs: [
          "fixed-supply-token-ledger",
          "crowdfund-goal-deadline",
          "create-address-predictor",
          "deterministic-create2-deployer",
        ],
        quiz: {
          prompt: "What is `anvil` in the Foundry toolchain?",
          options: [
            "A Solidity code formatter",
            "A block explorer",
            "A local Ethereum node for development and testing",
          ],
          correctIndex: 2,
          explanation:
            "Anvil runs a private chain on your machine with funded test accounts, so you can deploy and test without spending real ETH.",
        },
      },
      {
        id: "eco-ethereum-evm-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Learn the classic Ethereum bugs and the simple rules that prevent them.",
        lessons: [
          "Reentrancy",
          "Missing access control",
          "Why tx.origin is unsafe for login checks",
          "Unchecked external calls",
        ],
        challengeSlugs: [
          "reentrancy-vault-defense",
          "tx-origin-auth-bypass",
          "unrestricted-withdraw-all",
          "unprotected-token-mint",
        ],
        quiz: {
          prompt: "What is a reentrancy attack?",
          options: [
            "Sending the same signed transaction twice",
            "A contract you call calls back into yours before your first call has finished updating state",
            "Guessing another user's private key",
          ],
          correctIndex: 1,
          explanation:
            "If you send ETH before lowering the user's balance, the receiver can call withdraw again and be paid twice. Update state first, then make the external call.",
        },
      },
    ],
  },
  {
    slug: "complete-bnb",
    title: "Complete BNB Chain",
    trackType: "ecosystem",
    ecosystemId: "bnb",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 6,
    prerequisites: ["complete-solidity-1"],
    description:
      "Take your Solidity skills to BNB Smart Chain. Learn what is the same as Ethereum, what differs, and how to deploy and stay safe there.",
    modules: [
      {
        id: "eco-bnb-mod-1",
        title: "Module 1: How BNB Smart Chain Works",
        summary: "See how BNB Smart Chain runs the same EVM as Ethereum with a different set of validators.",
        lessons: [
          "An EVM-compatible chain",
          "Validators and Proof of Staked Authority",
          "Accounts and addresses",
        ],
        challengeSlugs: ["owner-gated-storage-box"],
        quiz: {
          prompt: "You wrote a Solidity contract for Ethereum. What do you usually need to do to run it on BNB Smart Chain?",
          options: [
            "Rewrite it in a different language",
            "Deploy the same compiled contract, because the chain runs EVM bytecode",
            "Ask the validators to approve the code first",
          ],
          correctIndex: 1,
          explanation:
            "BNB Smart Chain is EVM-compatible. The same Solidity code and tools work, and you only point them at a different network.",
        },
      },
      {
        id: "eco-bnb-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Understand gas paid in BNB, short block times and BEP-20 tokens.",
        lessons: [
          "Storage works as on Ethereum",
          "Paying gas in BNB",
          "Short block times",
          "BEP-20 tokens",
        ],
        challengeSlugs: ["capped-mintable-erc20", "erc20-allowance-helpers"],
        quiz: {
          prompt: "What is a BEP-20 token?",
          options: [
            "A token on BNB Smart Chain that uses the same interface as ERC-20",
            "A token that can only be held by validators",
            "An NFT standard",
          ],
          correctIndex: 0,
          explanation:
            "BEP-20 is the BNB Chain name for the ERC-20 interface, so the same token code and wallet support apply.",
        },
      },
      {
        id: "eco-bnb-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Point Foundry or Hardhat at BNB Smart Chain and deploy to the testnet.",
        lessons: [
          "Setting the RPC URL and chain ID",
          "Getting test BNB on BSC Testnet",
          "Deploying with Foundry or Hardhat",
          "Verifying your contract on the explorer",
        ],
        challengeSlugs: ["hello-first-contract-bnb"],
        quiz: {
          prompt: "Which settings change when you switch a Foundry project from Ethereum to BNB Smart Chain?",
          options: [
            "The Solidity syntax",
            "The test framework",
            "The network RPC URL and chain ID",
          ],
          correctIndex: 2,
          explanation:
            "The compiler and tests stay the same. Only the network you send transactions to is different.",
        },
      },
      {
        id: "eco-bnb-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Apply EVM security rules and add the checks that matter on a fast, busy chain.",
        lessons: [
          "The same EVM bugs apply",
          "Do not use block values as randomness",
          "Front-running and slippage limits",
          "Tokens that return false instead of reverting",
        ],
        challengeSlugs: ["predictable-lottery-guard", "slippage-frontrun-guard", "unchecked-erc20-transfer"],
        quiz: {
          prompt: "Why is `block.timestamp` a bad source of randomness for a lottery?",
          options: [
            "It is always zero on BNB Smart Chain",
            "It is known to everyone and the block producer has some control over it",
            "It costs too much gas to read",
          ],
          correctIndex: 1,
          explanation:
            "Anything a contract can read, an attacker can read too. Block values are public and can be nudged by whoever builds the block.",
        },
      },
    ],
  },
  {
    slug: "complete-base",
    title: "Complete Base",
    trackType: "ecosystem",
    ecosystemId: "base",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 6,
    prerequisites: ["complete-solidity-1"],
    description:
      "Learn Base, a layer 2 chain built on the OP Stack that settles to Ethereum. Deploy Solidity contracts there and learn what changes on a rollup.",
    modules: [
      {
        id: "eco-base-mod-1",
        title: "Module 1: How Base Works",
        summary: "Understand what a rollup is and how Base relates to Ethereum.",
        lessons: [
          "Layer 1 and layer 2",
          "Optimistic rollups and the OP Stack",
          "The sequencer",
          "Same EVM, same accounts",
        ],
        challengeSlugs: ["owner-gated-storage-box"],
        quiz: {
          prompt: "What does a rollup like Base do?",
          options: [
            "It runs transactions on its own chain and posts their data to Ethereum",
            "It replaces Ethereum's validators",
            "It stores Ethereum's private keys",
          ],
          correctIndex: 0,
          explanation:
            "Execution happens on the layer 2, which is cheaper. The data is published to Ethereum so the layer 2 state can be checked.",
        },
      },
      {
        id: "eco-base-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn the two parts of a Base fee and how assets move between Ethereum and Base.",
        lessons: [
          "Storage works as on Ethereum",
          "The L2 execution fee and the L1 data fee",
          "Deposits from Ethereum",
          "Withdrawals and the waiting period",
        ],
        challengeSlugs: ["bridge-deposit-box-nonces", "wrapped-ether-deposit-withdraw"],
        quiz: {
          prompt: "A Base transaction fee has two parts. What are they?",
          options: [
            "A fee in BNB and a fee in ETH",
            "A fee to the wallet app and a fee to the explorer",
            "A fee for running it on Base and a fee for posting its data to Ethereum",
          ],
          correctIndex: 2,
          explanation:
            "You pay for execution on the layer 2 and for the cost of publishing your transaction data on layer 1. Both are paid in ETH.",
        },
      },
      {
        id: "eco-base-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Deploy a contract to Base Sepolia with the tools you already use for Ethereum.",
        lessons: [
          "Configuring Foundry or Hardhat for Base",
          "Testing on Base Sepolia",
          "Deploying your contract",
          "Verifying on Basescan",
        ],
        challengeSlugs: ["web2-click-counter-base"],
        quiz: {
          prompt: "What is Base Sepolia?",
          options: [
            "A wallet app",
            "The Base test network, where tokens have no real value",
            "A Solidity compiler",
          ],
          correctIndex: 1,
          explanation:
            "Deploy to the testnet first. Mistakes there cost nothing, and the tools behave the same as on mainnet.",
        },
      },
      {
        id: "eco-base-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Handle cross-chain messages safely and plan for a sequencer outage.",
        lessons: [
          "Checking who sent a cross-chain message",
          "Address aliasing for L1 contracts",
          "When the sequencer is down",
          "Stale price feeds",
        ],
        challengeSlugs: ["lock-mint-bridge-pair", "chainlink-feed-staleness-checks", "cross-chain-message-guard"],
        quiz: {
          prompt: "Your Base contract accepts messages from a contract on Ethereum. What must it check?",
          options: [
            "Only that the message is not empty",
            "That the caller is the official messenger contract and the original L1 sender is the one you expect",
            "That the message arrived in an even-numbered block",
          ],
          correctIndex: 1,
          explanation:
            "Anyone can call your function directly. Checking both the messenger and the original sender is what proves the message really came from your L1 contract.",
        },
      },
    ],
  },
  {
    slug: "complete-arbitrum",
    title: "Complete Arbitrum",
    trackType: "ecosystem",
    ecosystemId: "arbitrum",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 6,
    prerequisites: ["complete-solidity-1"],
    description:
      "Learn Arbitrum, a layer 2 rollup on Ethereum. Deploy Solidity contracts, meet Stylus, and learn the details that differ from Ethereum.",
    modules: [
      {
        id: "eco-arbitrum-mod-1",
        title: "Module 1: How Arbitrum Works",
        summary: "See how Arbitrum Nitro runs EVM contracts and adds a second way to write them.",
        lessons: [
          "An optimistic rollup on Ethereum",
          "The Nitro stack and the sequencer",
          "Stylus: contracts compiled to WebAssembly",
          "Arbitrum precompiles such as ArbSys",
        ],
        challengeSlugs: ["owner-gated-storage-box"],
        quiz: {
          prompt: "What does Stylus add to Arbitrum?",
          options: [
            "A new wallet format",
            "A replacement for Solidity that removes the EVM",
            "A way to write contracts in languages such as Rust that run alongside Solidity contracts",
          ],
          correctIndex: 2,
          explanation:
            "Stylus contracts compile to WebAssembly. They share the same state as EVM contracts, so both kinds can call each other.",
        },
      },
      {
        id: "eco-arbitrum-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn how fees are made up and how messages travel from Ethereum to Arbitrum.",
        lessons: [
          "Shared state for Solidity and Stylus",
          "L2 gas plus the cost of L1 data",
          "Retryable tickets: messages from L1 to L2",
          "What block.number means on Arbitrum",
        ],
        challengeSlugs: ["bridge-deposit-box-nonces", "time-locked-piggy-bank"],
        quiz: {
          prompt: "On Arbitrum, what does `block.number` return inside a contract?",
          options: [
            "An approximate Ethereum (L1) block number, not the Arbitrum block number",
            "Always zero",
            "The number of transactions in the block",
          ],
          correctIndex: 0,
          explanation:
            "To get the Arbitrum block number you call the ArbSys precompile. Code that measures time in blocks needs to account for this.",
        },
      },
      {
        id: "eco-arbitrum-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Deploy with Foundry, try cargo-stylus and test against a local Nitro node.",
        lessons: [
          "Configuring Foundry for Arbitrum",
          "Running a local Nitro devnode",
          "Deploying to the Arbitrum testnet",
          "Building Stylus contracts with cargo-stylus",
        ],
        challengeSlugs: ["web2-click-counter-arbitrum"],
        quiz: {
          prompt: "Which tool is used to check and deploy Stylus contracts written in Rust?",
          options: ["anvil", "cargo-stylus", "tronbox"],
          correctIndex: 1,
          explanation:
            "cargo-stylus is the command-line tool for Stylus. Solidity contracts on Arbitrum still use Foundry or Hardhat.",
        },
      },
      {
        id: "eco-arbitrum-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Avoid the mistakes that come from cross-chain messages and layer 2 timing.",
        lessons: [
          "Refund addresses on retryable tickets",
          "Address aliasing for L1 contracts",
          "Timing logic and block numbers",
          "Stale price feeds when the sequencer is down",
        ],
        challengeSlugs: ["canonical-token-bridge-router", "chainlink-feed-staleness-checks", "cross-chain-message-guard"],
        quiz: {
          prompt: "Why must you set the refund addresses on a retryable ticket carefully?",
          options: [
            "They decide which language the contract uses",
            "They are only used for display in the explorer",
            "They receive leftover funds, and one of them can cancel the ticket",
          ],
          correctIndex: 2,
          explanation:
            "If these point to an address you do not control, refunds are lost and someone else may be able to cancel your message.",
        },
      },
    ],
  },
  {
    slug: "complete-tron",
    title: "Complete TRON",
    trackType: "ecosystem",
    ecosystemId: "tron",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 6,
    prerequisites: ["complete-solidity-1"],
    description:
      "Use Solidity on TRON. Learn the TRON Virtual Machine, the Energy and Bandwidth system that replaces plain gas, and how to deploy with TronBox.",
    modules: [
      {
        id: "eco-tron-mod-1",
        title: "Module 1: How TRON Works",
        summary: "Meet the TRON Virtual Machine, which is based on the EVM, and TRON's accounts and units.",
        lessons: [
          "The TVM and how it relates to the EVM",
          "Accounts and addresses that start with T",
          "TRX and its smallest unit, SUN",
        ],
        challengeSlugs: ["owner-gated-storage-box"],
        quiz: {
          prompt: "How many SUN are in 1 TRX?",
          options: ["1,000,000", "1,000,000,000", "10^18"],
          correctIndex: 0,
          explanation:
            "TRX has 6 decimal places. This differs from ETH, which has 18, so amounts copied from Ethereum code are often wrong.",
        },
      },
      {
        id: "eco-tron-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn how Bandwidth and Energy pay for transactions and how TRC-20 tokens work.",
        lessons: [
          "Storage slots on the TVM",
          "Bandwidth: paying for transaction size",
          "Energy: paying for contract execution",
          "TRC-20 tokens",
        ],
        challengeSlugs: ["fixed-supply-token-ledger", "capped-mintable-erc20"],
        quiz: {
          prompt: "What is Energy used for on TRON?",
          options: [
            "Voting for validators",
            "Paying for the bytes of a simple transfer",
            "Paying for the computation a smart contract does",
          ],
          correctIndex: 2,
          explanation:
            "Bandwidth covers the size of a transaction. Energy covers contract execution. You get both by staking TRX, or you pay TRX when you run short.",
        },
      },
      {
        id: "eco-tron-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Compile Solidity for the TVM and deploy to the Nile testnet with TronBox.",
        lessons: [
          "Setting up TronBox",
          "Compiling Solidity for the TVM",
          "Deploying to the Nile testnet",
          "Setting a fee limit",
        ],
        challengeSlugs: ["web2-click-counter-tron"],
        quiz: {
          prompt: "What is Nile?",
          options: [
            "A TRON wallet",
            "A TRON test network",
            "A TRON token standard",
          ],
          correctIndex: 1,
          explanation:
            "Nile is a public TRON testnet. Deploy and test there with free test TRX before going to mainnet.",
        },
      },
      {
        id: "eco-tron-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Apply EVM security habits and watch for the unit and resource differences on TRON.",
        lessons: [
          "6 decimals versus 18 decimals",
          "Running out of Energy in loops",
          "Checking token transfer results",
          "Pull payments instead of push payments",
        ],
        challengeSlugs: ["unchecked-erc20-transfer", "payout-loop-off-by-one", "dos-push-payment-pull"],
        quiz: {
          prompt: "A function pays every user in one loop over a list that keeps growing. What is the risk on TRON?",
          options: [
            "The loop will run faster over time",
            "The call can need more Energy than the fee limit allows and fail every time",
            "Users will be paid twice",
          ],
          correctIndex: 1,
          explanation:
            "Each loop step costs Energy. Once the list is long enough the call cannot finish. Let users withdraw one at a time instead.",
        },
      },
    ],
  },
  {
    slug: "complete-solana",
    title: "Complete Solana",
    trackType: "ecosystem",
    ecosystemId: "solana",
    language: "Rust",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 12,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn how Solana separates code from data, then build programs in Rust with Anchor. The course ends with the account checks every Solana program needs.",
    modules: [
      {
        id: "eco-solana-mod-1",
        title: "Module 1: How Solana Works",
        summary: "Understand programs and accounts, the two ideas everything on Solana is built from.",
        lessons: [
          "The Solana Virtual Machine",
          "Programs hold code, accounts hold data",
          "Account owners",
          "SOL and lamports",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "On Solana, where is a program's data stored?",
          options: [
            "Inside the program itself, next to the code",
            "In accounts that are separate from the program",
            "On the user's computer",
          ],
          correctIndex: 1,
          explanation:
            "A Solana program is only code. Its data lives in other accounts that the program owns, which is different from an Ethereum contract.",
        },
      },
      {
        id: "eco-solana-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "See how transactions name their accounts up front and what it costs to store data.",
        lessons: [
          "Transactions and instructions",
          "Listing accounts so transactions can run in parallel",
          "Rent and the rent-exempt minimum",
          "Program derived addresses",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why must a Solana transaction list every account it will read or write?",
          options: [
            "So the wallet can show a nicer screen",
            "Because accounts are deleted if they are not listed",
            "So the network can run transactions that touch different accounts at the same time",
          ],
          correctIndex: 2,
          explanation:
            "Knowing the accounts in advance lets validators see which transactions do not overlap and run them in parallel.",
        },
      },
      {
        id: "eco-solana-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Write a program with Anchor, test it locally and deploy it.",
        lessons: [
          "Anchor project layout",
          "Building and testing with anchor build and anchor test",
          "Using the Solana CLI and a local validator",
          "Deploying and the upgrade authority",
        ],
        challengeSlugs: ["hello-first-contract-solana"],
        quiz: {
          prompt: "What can the upgrade authority of a Solana program do?",
          options: [
            "Replace the program's code with a new version",
            "Read users' private keys",
            "Change the price of SOL",
          ],
          correctIndex: 0,
          explanation:
            "Programs are upgradeable by default. Whoever holds the upgrade authority controls the code, so that key must be kept safe or the authority removed.",
        },
      },
      {
        id: "eco-solana-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Learn the account checks that stop attackers from passing in fake data.",
        lessons: [
          "Missing signer checks",
          "Missing owner checks",
          "Program derived address seeds that collide",
          "Calling the wrong program",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why must a program check which program owns an account before trusting its data?",
          options: [
            "Owner checks make the transaction cheaper",
            "The caller chooses which accounts to pass in, so an attacker can pass an account they created with fake data",
            "Accounts without an owner check are deleted",
          ],
          correctIndex: 1,
          explanation:
            "Only the owning program can write to an account. If the owner is your program, the data was written by your code and not by an attacker.",
        },
      },
    ],
  },
  {
    slug: "complete-stellar",
    title: "Complete Stellar",
    trackType: "ecosystem",
    ecosystemId: "stellar",
    language: "Rust",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Build smart contracts on Stellar with Soroban and Rust. Learn how storage expires, how authorization works and how to deploy with the Stellar CLI.",
    modules: [
      {
        id: "eco-stellar-mod-1",
        title: "Module 1: How Stellar & Soroban Work",
        summary: "See how Soroban contracts sit next to classic Stellar accounts.",
        lessons: [
          "Classic Stellar accounts",
          "Soroban contracts and WebAssembly",
          "XLM and stroops",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How is a Soroban contract usually written and run?",
          options: [
            "Written in Solidity and run on the EVM",
            "Written in Python and run by validators directly",
            "Written in Rust and compiled to WebAssembly",
          ],
          correctIndex: 2,
          explanation:
            "Soroban runs WebAssembly. The Soroban Rust SDK is the standard way to write contracts for it.",
        },
      },
      {
        id: "eco-stellar-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn the three kinds of contract storage and why stored data has a lifetime.",
        lessons: [
          "Instance, persistent and temporary storage",
          "Time to live and extending it",
          "Archived data and restoring it",
          "Resource fees",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What happens to a temporary storage entry when its time to live runs out?",
          options: [
            "It is deleted for good",
            "It is archived and can be restored later",
            "It is moved to persistent storage",
          ],
          correctIndex: 0,
          explanation:
            "Temporary entries are cheap because they disappear. Persistent entries are archived instead and can be restored, so use them for data you cannot lose.",
        },
      },
      {
        id: "eco-stellar-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Use the Soroban SDK and the Stellar CLI to test and deploy a contract.",
        lessons: [
          "Project setup with the Soroban SDK",
          "Unit tests with cargo test",
          "Building the Wasm file",
          "Uploading, deploying and invoking with the Stellar CLI",
        ],
        challengeSlugs: ["hello-first-contract-stellar"],
        quiz: {
          prompt: "What are the two steps behind deploying a Soroban contract?",
          options: [
            "Mint a token, then burn it",
            "Upload the Wasm code, then create a contract instance from it",
            "Email the code to a validator, then wait for approval",
          ],
          correctIndex: 1,
          explanation:
            "The code is stored once on the ledger. Each contract instance points to that code and has its own address and storage.",
        },
      },
      {
        id: "eco-stellar-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Use require_auth correctly and keep your contract's data alive.",
        lessons: [
          "Forgetting require_auth",
          "Data that expires too early",
          "Stopping a contract from being initialized twice",
          "Overflow checks on amounts",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does `from.require_auth()` do in a Soroban contract?",
          options: [
            "It sends XLM to the `from` address",
            "It checks that `from` has a high enough balance",
            "It makes the call fail unless the `from` address approved it",
          ],
          correctIndex: 2,
          explanation:
            "Without this check anyone could pass another user's address as `from` and move that user's funds.",
        },
      },
    ],
  },
  {
    slug: "complete-sui",
    title: "Complete Sui",
    trackType: "ecosystem",
    ecosystemId: "sui",
    language: "Move",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Sui, where everything on-chain is an object with an owner. Write Move packages, test them with the Sui CLI and learn how to protect shared objects.",
    modules: [
      {
        id: "eco-sui-mod-1",
        title: "Module 1: How Sui Works",
        summary: "Learn the object model that makes Sui different from account-based chains.",
        lessons: [
          "Everything is an object",
          "Object IDs",
          "Owned, shared and immutable objects",
          "Addresses and the SUI token",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Which list names the three main kinds of object on Sui?",
          options: [
            "Owned, shared and immutable",
            "Hot, warm and cold",
            "Public, private and internal",
          ],
          correctIndex: 0,
          explanation:
            "An owned object belongs to one address. A shared object can be used by anyone. An immutable object can never change.",
        },
      },
      {
        id: "eco-sui-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "See why transactions on owned objects are fast and what you pay to store data.",
        lessons: [
          "Objects are stored by ID",
          "The fast path for owned objects",
          "Shared objects need ordering",
          "Gas, storage fees and rebates",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why can a transaction that uses only owned objects be processed faster?",
          options: [
            "It is not checked by validators",
            "It pays no gas",
            "Only the owner can use those objects, so it does not need to be ordered against other users' transactions",
          ],
          correctIndex: 2,
          explanation:
            "Two people cannot compete for an object only one of them owns. Shared objects can be used by many people, so those transactions must be put in order first.",
        },
      },
      {
        id: "eco-sui-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Build and test a Move package with the Sui CLI and publish it.",
        lessons: [
          "Package layout and Move.toml",
          "Building with sui move build",
          "Testing with sui move test",
          "Publishing and the UpgradeCap",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "When you publish a package you receive an `UpgradeCap` object. What is it for?",
          options: [
            "It pays the gas for your users",
            "Whoever holds it can publish upgrades to that package",
            "It lists everyone who has used the package",
          ],
          correctIndex: 1,
          explanation:
            "Published code cannot be edited in place. The UpgradeCap is the permission to publish a new version, so guard it or destroy it to make the package final.",
        },
      },
      {
        id: "eco-sui-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Protect shared objects and keep permission objects in the right hands.",
        lessons: [
          "Access control on shared objects",
          "Capability objects that leak",
          "Checking that an object is the one you expect",
          "Looking after the UpgradeCap",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "A function takes a shared object as a mutable argument. Who can call it?",
          options: [
            "Only the package publisher",
            "Only validators",
            "Anyone, so the function itself must check permissions",
          ],
          correctIndex: 2,
          explanation:
            "Shared objects are open to all transactions. If a change should be restricted, require a capability object or check the sender inside the function.",
        },
      },
    ],
  },
  {
    slug: "complete-aptos",
    title: "Complete Aptos",
    trackType: "ecosystem",
    ecosystemId: "aptos",
    language: "Move",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Aptos, where Move code and data live under account addresses. Build, test and publish Move modules with the Aptos CLI.",
    modules: [
      {
        id: "eco-aptos-mod-1",
        title: "Module 1: How Aptos Works",
        summary: "See how accounts hold both Move code and the data it creates.",
        lessons: [
          "The Aptos Move VM",
          "Accounts and addresses",
          "Modules are published to accounts",
          "Resources are stored under accounts",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Where does a Move module live on Aptos?",
          options: [
            "Under the address of the account that published it",
            "In a separate chain for code",
            "Inside every user's wallet",
          ],
          correctIndex: 0,
          explanation:
            "A module's full name starts with the publishing account's address. Other code refers to it by that address and the module name.",
        },
      },
      {
        id: "eco-aptos-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Store and read resources, and learn how Aptos runs many transactions at once.",
        lessons: [
          "Global storage: address plus type",
          "move_to, borrow_global and exists",
          "Parallel execution with Block-STM",
          "Gas, APT and octas",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How many resources of the same type can one account hold?",
          options: [
            "As many as it wants",
            "At most one",
            "Exactly two",
          ],
          correctIndex: 1,
          explanation:
            "Global storage is keyed by address and type. To keep many items, store one resource that holds a collection such as a table or vector.",
        },
      },
      {
        id: "eco-aptos-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Use the Aptos CLI to compile, test and publish a Move package.",
        lessons: [
          "Package layout and Move.toml",
          "Compiling with aptos move compile",
          "Testing with aptos move test",
          "Publishing and upgrade policies",
        ],
        challengeSlugs: ["hello-first-contract-aptos"],
        quiz: {
          prompt: "A package is published with the `compatible` upgrade policy. What does that allow?",
          options: [
            "No upgrades at all",
            "Any change, including deleting public functions",
            "Upgrades that keep existing public functions and struct layouts working",
          ],
          correctIndex: 2,
          explanation:
            "Compatible upgrades may add things but cannot break code and data that already depend on the package. The `immutable` policy blocks upgrades entirely.",
        },
      },
      {
        id: "eco-aptos-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Check signers properly and use Move's safety tools.",
        lessons: [
          "Checking the signer's address",
          "Public functions that expose too much",
          "Arithmetic that aborts",
          "Stating rules with the Move Prover",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What happens in Move when adding two integers overflows?",
          options: [
            "The result wraps around to a small number",
            "The transaction aborts",
            "The result becomes zero",
          ],
          correctIndex: 1,
          explanation:
            "Move checks arithmetic at run time. An overflow stops the transaction and undoes its changes, so balances cannot wrap.",
        },
      },
    ],
  },
  {
    slug: "complete-starknet",
    title: "Complete Starknet",
    trackType: "ecosystem",
    ecosystemId: "starknet",
    language: "Cairo",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Starknet, a layer 2 that proves its work to Ethereum with STARK proofs. Write Cairo contracts and test them with Scarb and Starknet Foundry.",
    modules: [
      {
        id: "eco-starknet-mod-1",
        title: "Module 1: How Starknet Works",
        summary: "Understand validity proofs and why every Starknet account is a contract.",
        lessons: [
          "A validity rollup on Ethereum",
          "The Cairo VM",
          "Every account is a smart contract",
          "Validate and execute",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is a user account on Starknet?",
          options: [
            "A private key with no code, as on Ethereum",
            "An entry in a list kept by the sequencer",
            "A smart contract that decides which transactions it accepts",
          ],
          correctIndex: 2,
          explanation:
            "This is called native account abstraction. Because the account is code, it can set its own rules for signatures and approvals.",
        },
      },
      {
        id: "eco-starknet-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Follow a transaction from the sequencer to a proof checked on Ethereum.",
        lessons: [
          "Contract storage",
          "From sequencer to proof",
          "Classes and contract instances",
          "Paying fees",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How does Ethereum know that Starknet's transactions were run correctly?",
          options: [
            "It checks a cryptographic proof instead of running the transactions again",
            "It trusts the sequencer without checking",
            "Every Ethereum validator re-runs every Starknet transaction",
          ],
          correctIndex: 0,
          explanation:
            "A STARK proof is much cheaper to check than the work it proves. That is how Starknet moves computation off Ethereum while keeping it verifiable.",
        },
      },
      {
        id: "eco-starknet-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Build with Scarb, test with Starknet Foundry and deploy in two steps.",
        lessons: [
          "Scarb projects and Scarb.toml",
          "Testing with snforge",
          "A local devnet with Katana",
          "Declare, then deploy",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is the difference between declaring and deploying on Starknet?",
          options: [
            "They are two names for the same step",
            "Declaring registers the contract code as a class, and deploying creates a contract instance from that class",
            "Declaring is for tests, and deploying is for mainnet",
          ],
          correctIndex: 1,
          explanation:
            "A class is identified by its class hash. Many contract instances can be deployed from one declared class, each with its own storage.",
        },
      },
      {
        id: "eco-starknet-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Avoid number bugs, unsafe message handlers and weak access control.",
        lessons: [
          "felt252 arithmetic wraps around",
          "Checking the sender in L1 handlers",
          "Limits on account validation code",
          "Access control with get_caller_address",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why is it risky to store a token balance as a raw `felt252` and subtract from it?",
          options: [
            "felt252 values cannot be stored",
            "felt252 can only hold text",
            "Subtracting more than the balance wraps to a huge number instead of failing",
          ],
          correctIndex: 2,
          explanation:
            "Field arithmetic has no underflow error. Use an unsigned integer type such as `u256`, which panics when the result would go below zero.",
        },
      },
    ],
  },
  {
    slug: "complete-cardano",
    title: "Complete Cardano",
    trackType: "ecosystem",
    ecosystemId: "cardano",
    language: "Aiken",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Cardano's UTXO model, where a contract is a rule that approves or rejects a transaction. Write validators in Aiken and learn the bugs unique to this model.",
    modules: [
      {
        id: "eco-cardano-mod-1",
        title: "Module 1: How Cardano Works",
        summary: "Learn the extended UTXO model and what a validator script does.",
        lessons: [
          "UTXOs instead of account balances",
          "Validators: scripts that say yes or no",
          "Datum, redeemer and script context",
          "ADA and lovelace",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does a Cardano validator script do?",
          options: [
            "It stores a balance and changes it when called",
            "It decides whether a transaction is allowed to spend an output locked by the script",
            "It sends transactions on its own at set times",
          ],
          correctIndex: 1,
          explanation:
            "A validator does not hold or change state. It only checks a proposed transaction and accepts or rejects it.",
        },
      },
      {
        id: "eco-cardano-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "See how state is carried in outputs and why transactions are built off-chain.",
        lessons: [
          "Keeping state in a datum",
          "Updating state by spending and recreating an output",
          "Building transactions off-chain",
          "Predictable fees and minimum ADA",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "A contract's state is kept in the datum of a UTXO. How is that state updated?",
          options: [
            "A transaction spends the UTXO and creates a new one with the new datum",
            "The datum is edited in place",
            "The validator rewrites its own code",
          ],
          correctIndex: 0,
          explanation:
            "UTXOs cannot be changed, only spent. The validator checks that the new output carries on the state correctly.",
        },
      },
      {
        id: "eco-cardano-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Write and test a validator with Aiken and work out its on-chain address.",
        lessons: [
          "Starting an Aiken project",
          "Writing tests and running aiken check",
          "Building the compiled script",
          "Script hashes and script addresses",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Where does a script's address come from on Cardano?",
          options: [
            "It is chosen by the developer",
            "It is assigned by the first validator to see it",
            "It is derived from the hash of the compiled script",
          ],
          correctIndex: 2,
          explanation:
            "The address is tied to the exact code. Changing the script changes its hash, which gives a different address.",
        },
      },
      {
        id: "eco-cardano-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Learn the bugs that come from the UTXO model and how to check for them.",
        lessons: [
          "Double satisfaction",
          "Forgetting to check the continuing output",
          "Minting policies that allow too much",
          "Checking the whole transaction, not one input",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is a double satisfaction bug?",
          options: [
            "A transaction that is submitted twice",
            "One payment in a transaction is counted as meeting the conditions of two script inputs at once",
            "A validator that runs out of memory",
          ],
          correctIndex: 1,
          explanation:
            "Each input's validator runs separately and may see the same output. Tie each expected payment to a specific input so it cannot be counted twice.",
        },
      },
    ],
  },
  {
    slug: "complete-near",
    title: "Complete NEAR",
    trackType: "ecosystem",
    ecosystemId: "near",
    language: "TypeScript / Rust",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn how NEAR works: named accounts, access keys, storage staking and calls between contracts that finish later. Every module has challenges that run your TypeScript code.",
    modules: [
      {
        id: "eco-near-mod-1",
        title: "Module 1: How NEAR Works",
        summary: "Meet NEAR's readable account names, its access keys and its WebAssembly runtime.",
        lessons: [
          "Named accounts such as alice.near",
          "Full access keys and function-call keys",
          "Contracts are deployed to accounts",
          "The WebAssembly runtime",
        ],
        challengeSlugs: ["near-first-variable-storage", "near-status-message", "near-owner-config-log"],
        quiz: {
          prompt: "What can a function-call access key do?",
          options: [
            "Anything the account owner can do",
            "Delete the account",
            "Only call allowed methods on one contract, without transferring NEAR",
          ],
          correctIndex: 2,
          explanation:
            "Function-call keys are limited on purpose. An app can hold one to act for you without being able to move your funds.",
        },
      },
      {
        id: "eco-near-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn how contract storage is paid for and how calls between contracts work.",
        lessons: [
          "Key-value storage per account",
          "Storage staking",
          "Gas and attached deposits",
          "Calls between contracts run as later receipts",
        ],
        challengeSlugs: [
          "near-counter-contract",
          "near-donation-ledger",
          "near-storage-registration",
          "near-timelocked-savings",
        ],
        quiz: {
          prompt: "What is storage staking on NEAR?",
          options: [
            "An account must keep some NEAR locked in proportion to the data it stores",
            "Validators stake NEAR to produce blocks",
            "Users earn interest for storing data",
          ],
          correctIndex: 0,
          explanation:
            "Storing more data locks more NEAR on the contract's account. Deleting data frees it again. This is why many contracts ask users for a storage deposit.",
        },
      },
      {
        id: "eco-near-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Write contracts with near-sdk-js, test them in a sandbox and deploy to an account.",
        lessons: [
          "Writing a contract with near-sdk-js",
          "Rust contracts and cargo-near",
          "Testing with near-workspaces",
          "Deploying to a testnet account",
        ],
        challengeSlugs: [
          "near-guestbook",
          "near-todo-list",
          "near-single-vote-poll",
          "near-minimal-fungible-token",
        ],
        quiz: {
          prompt: "What is near-workspaces used for?",
          options: [
            "Designing a web page for your app",
            "Running tests against contracts in a local sandbox",
            "Buying NEAR tokens",
          ],
          correctIndex: 1,
          explanation:
            "It starts a local NEAR sandbox, creates test accounts and lets your tests deploy and call contracts as they would on a real network.",
        },
      },
      {
        id: "eco-near-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Fix the bugs that come from NEAR's account model and its delayed calls.",
        lessons: [
          "Predecessor versus signer",
          "State is not rolled back when a later call fails",
          "Protecting callbacks",
          "Storage costs as an attack",
        ],
        challengeSlugs: [
          "near-signer-predecessor-bypass",
          "near-callback-rollback-guard",
          "near-fee-recipient-takeover",
          "near-allowlist-registry",
        ],
        quiz: {
          prompt: "For permission checks, why should a contract use the predecessor account and not the signer account?",
          options: [
            "The signer account is always empty",
            "The predecessor is cheaper to read",
            "The signer started the transaction, but another contract in between may be the one actually calling you",
          ],
          correctIndex: 2,
          explanation:
            "The predecessor is the direct caller. Trusting the signer lets a malicious contract act with the rights of any user who was tricked into calling it.",
        },
      },
    ],
  },
  {
    slug: "complete-cosmos",
    title: "Complete Cosmos",
    trackType: "ecosystem",
    ecosystemId: "cosmos",
    language: "Rust",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn smart contracts in the Cosmos ecosystem with CosmWasm and Rust. Cover the message-based model, contract storage, testing and safe handling of replies and cross-chain packets.",
    modules: [
      {
        id: "eco-cosmos-mod-1",
        title: "Module 1: How Cosmos & CosmWasm Work",
        summary: "See how Cosmos chains are built and how CosmWasm contracts talk through messages.",
        lessons: [
          "Many chains built with the Cosmos SDK",
          "CosmWasm: WebAssembly contracts",
          "The actor model: contracts send messages",
          "Accounts and contract addresses",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "How does a CosmWasm contract ask another contract to do something?",
          options: [
            "It returns a message, which the chain delivers after the current function finishes",
            "It edits the other contract's storage directly",
            "It cannot interact with other contracts",
          ],
          correctIndex: 0,
          explanation:
            "This is the actor model. Because a contract finishes and saves its own work before the next message runs, classic reentrancy is much harder.",
        },
      },
      {
        id: "eco-cosmos-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn the contract entry points, how data is stored and how messages are chained.",
        lessons: [
          "Entry points: instantiate, execute and query",
          "Storing data with Item and Map",
          "Submessages and replies",
          "Gas and fees in the chain's own token",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is the `query` entry point for?",
          options: [
            "Changing the contract's admin",
            "Sending tokens",
            "Reading data from the contract without changing state",
          ],
          correctIndex: 2,
          explanation:
            "Queries are read-only. Anything that changes state goes through `execute`.",
        },
      },
      {
        id: "eco-cosmos-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Test contracts with cw-multi-test and follow the store, instantiate and migrate steps.",
        lessons: [
          "Compiling Rust to WebAssembly",
          "Unit tests with cargo test",
          "Multi-contract tests with cw-multi-test",
          "Store code, instantiate and migrate",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "You upload contract code to a chain and get a code ID. What is it used for?",
          options: [
            "Paying transaction fees",
            "Creating one or more contract instances from that code",
            "Logging in to a block explorer",
          ],
          correctIndex: 1,
          explanation:
            "Uploading stores the code once. Each instantiate call with that code ID creates a new contract with its own address and storage.",
        },
      },
      {
        id: "eco-cosmos-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Handle replies, cross-chain packets and admin rights with care.",
        lessons: [
          "Checking the sender of a message",
          "Handling errors in replies",
          "Validating IBC channels",
          "Who can migrate a contract",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Who can migrate a CosmWasm contract to new code?",
          options: [
            "Anyone who pays the gas",
            "The admin address set for the contract, and nobody if no admin is set",
            "Only the chain's validators",
          ],
          correctIndex: 1,
          explanation:
            "The admin can replace the contract's code, so that address controls everything the contract holds. Users should check who the admin is.",
        },
      },
    ],
  },
  {
    slug: "complete-algorand",
    title: "Complete Algorand",
    trackType: "ecosystem",
    ecosystemId: "algorand",
    language: "Python / TEAL",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Algorand: built-in assets, grouped transactions and applications that run on the Algorand Virtual Machine. Build with AlgoKit and learn the transaction fields you must always check.",
    modules: [
      {
        id: "eco-algorand-mod-1",
        title: "Module 1: How Algorand Works",
        summary: "Meet the Algorand Virtual Machine, accounts and assets that are part of the chain itself.",
        lessons: [
          "The Algorand Virtual Machine",
          "Accounts, ALGO and microAlgos",
          "Algorand Standard Assets",
          "Applications and app IDs",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What is an Algorand Standard Asset (ASA)?",
          options: [
            "A token that must be written as a smart contract",
            "A type of validator",
            "A token created with a built-in feature of the chain, with no contract needed",
          ],
          correctIndex: 2,
          explanation:
            "Assets are a native part of Algorand. You create one with a single transaction, and the chain itself tracks balances.",
        },
      },
      {
        id: "eco-algorand-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "Learn the three places an application can store data and how grouped transactions work.",
        lessons: [
          "Global state and local state",
          "Box storage",
          "Atomic transaction groups",
          "Fees and minimum balances",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Several transactions are sent as one atomic group. What is guaranteed?",
          options: [
            "Either all of them succeed or none of them do",
            "They are free",
            "They run on different days",
          ],
          correctIndex: 0,
          explanation:
            "A group can hold up to 16 transactions. This makes swaps safe: a payment and what it pays for happen together or not at all.",
        },
      },
      {
        id: "eco-algorand-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Use AlgoKit to write a contract in Algorand Python, test it and deploy it.",
        lessons: [
          "Starting a project with AlgoKit",
          "Writing contracts in Algorand Python",
          "How code compiles to TEAL",
          "Testing and deploying on a local network",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does an Algorand Python contract compile to?",
          options: [
            "EVM bytecode",
            "TEAL, the language the Algorand Virtual Machine runs",
            "WebAssembly",
          ],
          correctIndex: 1,
          explanation:
            "TEAL is the low-level language of the AVM. Higher-level languages compile down to it, and deploying the result gives you an application ID.",
        },
      },
      {
        id: "eco-algorand-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Check the transaction fields that can hand over an account or drain it.",
        lessons: [
          "The RekeyTo field",
          "CloseRemainderTo and AssetCloseTo",
          "Checking group size and order",
          "Checking who the sender is",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "Why should code that approves transactions check the `RekeyTo` field?",
          options: [
            "It sets the transaction fee",
            "It decides which language the contract uses",
            "If it is set, control of the account passes to another address",
          ],
          correctIndex: 2,
          explanation:
            "Rekeying changes which key can sign for an account. Logic that approves a transaction without checking this can give the account away.",
        },
      },
    ],
  },
  {
    slug: "complete-tezos",
    title: "Complete Tezos",
    trackType: "ecosystem",
    ecosystemId: "tezos",
    language: "LIGO / SmartPy",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Tezos smart contracts: typed storage, entrypoints and the Michelson virtual machine. Write contracts in LIGO or SmartPy and learn how calls between contracts are ordered.",
    modules: [
      {
        id: "eco-tezos-mod-1",
        title: "Module 1: How Tezos Works",
        summary: "Meet Michelson, the two kinds of account and the units of tez.",
        lessons: [
          "Michelson: a stack-based VM",
          "User accounts that start with tz",
          "Contract accounts that start with KT1",
          "Tez and mutez",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What kind of account has an address starting with `KT1`?",
          options: [
            "A smart contract",
            "A user account controlled by a private key",
            "A validator's voting key",
          ],
          correctIndex: 0,
          explanation:
            "Contracts are called originated accounts and start with KT1. User accounts are called implicit accounts and start with tz1, tz2 or tz3.",
        },
      },
      {
        id: "eco-tezos-mod-2",
        title: "Module 2: State, Transactions & Fees",
        summary: "See how an entrypoint returns new storage and a list of operations to run next.",
        lessons: [
          "One typed storage value per contract",
          "Big maps for large tables",
          "Entrypoints return operations and new storage",
          "Gas and storage fees",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "An entrypoint returns an operation that calls another contract. When does that call run?",
          options: [
            "Immediately, in the middle of the entrypoint",
            "After the current entrypoint has finished and its new storage is saved",
            "In the next block",
          ],
          correctIndex: 1,
          explanation:
            "Tezos contracts do not call each other mid-function. They return operations, which are added to a queue and run afterwards.",
        },
      },
      {
        id: "eco-tezos-mod-3",
        title: "Module 3: Build, Test & Deploy",
        summary: "Compile a contract with LIGO or SmartPy, test it and originate it.",
        lessons: [
          "Writing a contract in LIGO",
          "Writing a contract in SmartPy",
          "Testing with LIGO tests and SmartPy scenarios",
          "Originating a contract",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "What does it mean to originate a contract on Tezos?",
          options: [
            "To delete it",
            "To pause it",
            "To deploy it, with its code and starting storage, and get a KT1 address",
          ],
          correctIndex: 2,
          explanation:
            "Origination is the Tezos word for deployment. You supply the compiled Michelson code and the initial storage value.",
        },
      },
      {
        id: "eco-tezos-mod-4",
        title: "Module 4: Security Pitfalls",
        summary: "Learn how operation ordering, callbacks and amounts can go wrong.",
        lessons: [
          "The order in which queued operations run",
          "Checking who sent a callback",
          "Sender versus source",
          "Safe arithmetic with mutez",
        ],
        challengeSlugs: [],
        quiz: {
          prompt: "For permission checks, why use the sender and not the source?",
          options: [
            "The source is always a contract",
            "The source is the user who started the chain of calls, while the sender is the account calling you right now",
            "The sender costs less gas to read",
          ],
          correctIndex: 1,
          explanation:
            "If you trust the source, a malicious contract that a user calls can pass your check with that user's identity. The sender is the direct caller.",
        },
      },
    ],
  },
];
