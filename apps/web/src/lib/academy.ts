import {
  COMPLETE_SOLIDITY_1_PROJECTS,
  MODULE_1_LESSONS,
  MODULE_2_LESSONS,
  MODULE_3_LESSONS,
  MODULE_4_LESSONS,
  MODULE_5_LESSONS,
  MODULE_6_LESSONS,
  MODULE_7_LESSONS,
  MODULE_8_LESSONS,
} from "./courses/complete-solidity-1/curriculum";
import type {
  AcademyGuidedProject,
  AcademyTutorLesson,
} from "./courses/complete-solidity-1/types";
import { LANGUAGE_COURSES } from "./courses/catalog/languages";
import { ECOSYSTEM_COURSES } from "./courses/catalog/ecosystems";

export type AcademyTrackType =
  | "foundation"
  | "language"
  | "ecosystem"
  | "cross-language"
  | "specialization";

export interface AcademyQuizQuestion {
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyModule {
  id: string;
  title: string;
  summary: string;
  lessons: readonly string[];
  detailedLessons?: readonly AcademyTutorLesson[];
  challengeSlugs: readonly string[];
  quiz: AcademyQuizQuestion;
}

export interface AcademyCourse {
  slug: string;
  title: string;
  trackType: AcademyTrackType;
  ecosystemId: string;
  language: string;
  difficulty: string;
  estimatedHours: number;
  durationLabel?: string;
  prerequisites: readonly string[];
  description: string;
  modules: readonly AcademyModule[];
  hasTheoryAssessment?: boolean;
  totalTheoryQuestions?: number;
  guidedProjects?: readonly AcademyGuidedProject[];
}

export const ACADEMY_TRACK_LABELS: Record<AcademyTrackType, string> = {
  foundation: "Foundations",
  language: "Language Academies",
  ecosystem: "Ecosystem Academies",
  "cross-language": "Cross-Language",
  specialization: "DeFi & Security",
};

export const ACADEMY_COURSES: readonly AcademyCourse[] = [
  {
    slug: "programming-from-zero",
    title: "Programming & Smart Contracts from Zero",
    trackType: "foundation",
    ecosystemId: "ethereum-evm",
    language: "Solidity / TypeScript",
    difficulty: "Level 0: Absolute Beginner",
    estimatedHours: 4,
    prerequisites: [],
    description:
      "Start with zero prior experience. Learn state variables, functions, parameters, arithmetic safety, and your first persistent contract storage.",
    modules: [
      {
        id: "mod-variables-state",
        title: "Module 1: Variables, State & Persistence",
        summary: "Understand how persistent contract storage differs from ephemeral function memory.",
        lessons: [
          "What is a state variable?",
          "Reading state with view getters vs mutating state with setters",
          "Emitting events when state changes",
        ],
        challengeSlugs: ["first-variable-storage", "immutable-constant-config"],
        quiz: {
          prompt: "Why do getter functions in Solidity use the `view` modifier?",
          options: [
            "They are allowed to modify storage without paying gas",
            "They promise not to modify on-chain state and can be called off-chain without a transaction",
            "They automatically emit an event on every read",
          ],
          correctIndex: 1,
          explanation:
            "`view` functions read state without writing to storage, allowing off-chain RPC calls to execute them for free.",
        },
      },
      {
        id: "mod-functions-control",
        title: "Module 2: Functions, Parameters & Bounds",
        summary: "Write pure functions, validate inputs, and guard against underflow/division by zero.",
        lessons: [
          "Function parameters and return values",
          "Using custom errors for invalid inputs",
          "Enforcing bounds on counters and registries",
        ],
        challengeSlugs: ["simple-calculator-functions", "bounded-counter", "address-book-labels"],
        quiz: {
          prompt: "What happens in Solidity 0.8+ if you subtract `5 - 10` on `uint256` without a guard?",
          options: [
            "It wraps around to type(uint256).max - 4 silently",
            "It returns 0",
            "It reverts with an arithmetic underflow panic (or custom error if checked first)",
          ],
          correctIndex: 2,
          explanation:
            "Solidity 0.8+ performs checked arithmetic by default and reverts on underflow/overflow.",
        },
      },
    ],
  },
  {
    slug: "solidity-engineering-academy",
    title: "Solidity Engineering Academy",
    trackType: "language",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 10,
    prerequisites: ["programming-from-zero"],
    description:
      "Master Solidity storage layout, custom errors, token standards (ERC-20 / ERC-721), Merkle proofs, and multi-sig access control.",
    modules: [
      {
        id: "mod-sol-tokens",
        title: "Module 1: Token Standards & Ownership",
        summary: "Implement safe ERC-20 accounting, allowances, and ERC-721 metadata/royalties.",
        lessons: [
          "Mappings, allowances, and transferFrom invariants",
          "Two-step ownership transfers vs single-step renounce risks",
          "NFT ownership and royalty interfaces",
        ],
        challengeSlugs: ["two-step-ownership-transfer", "erc20-token-vault", "erc721-royalty-nft"],
        quiz: {
          prompt: "Why is two-step ownership transfer safer than a single-step `transferOwnership(newOwner)`?",
          options: [
            "It uses less gas on deployment",
            "It prevents permanently locking admin control if the owner mistypes the new address",
            "It allows multiple owners to share one private key",
          ],
          correctIndex: 1,
          explanation:
            "Requiring the pending owner to call `acceptOwnership()` proves the target address can actually sign transactions.",
        },
      },
      {
        id: "mod-sol-infra",
        title: "Module 2: Merkle Verification & Multisig",
        summary: "Verify O(log N) Merkle proofs and coordinate M-of-N multisig approvals.",
        lessons: [
          "Leaf double-hashing to prevent second-preimage attacks",
          "Threshold approval counting without duplicate votes",
        ],
        challengeSlugs: ["merkle-airdrop-claim", "access-control-multisig"],
        quiz: {
          prompt: "How do you prevent a multisig signer from voting twice on the same proposal?",
          options: [
            "Track a nested mapping `approved[proposalId][signer]` and revert if already true",
            "Check `tx.origin == msg.sender`",
            "Emit an event after each vote",
          ],
          correctIndex: 0,
          explanation:
            "Recording per-proposal per-signer approval state guarantees each authorized signer is counted at most once.",
        },
      },
    ],
  },
  {
    slug: "complete-solidity-1",
    title: "Complete Solidity – 1",
    trackType: "language",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Absolute Beginner → Beginner",
    estimatedHours: 30,
    durationLabel: "~25–35h",
    prerequisites: ["programming-from-zero"],
    description:
      "Learn Solidity from absolute zero. Understand blockchain programming, smart contract fundamentals, variables, functions, data structures, Ether transactions and build your first real-world smart contracts through practical coding challenges.",
    hasTheoryAssessment: true,
    totalTheoryQuestions: 50,
    guidedProjects: COMPLETE_SOLIDITY_1_PROJECTS,
    modules: [
      {
        id: "cs1-mod-1",
        title: "Module 1: Blockchain & Solidity Fundamentals",
        summary:
          "Understand decentralized ledgers, Web3, Ethereum, the EVM, gas, wallets, and build your first Solidity contracts.",
        lessons: MODULE_1_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_1_LESSONS,
        challengeSlugs: [
          "cs1-hello-solidity",
          "cs1-store-your-name",
          "cs1-store-your-age",
          "cs1-favorite-number",
          "cs1-return-a-number",
        ],
        quiz: {
          prompt: "What role does the EVM play when you deploy and invoke a Solidity smart contract?",
          options: [
            "It stores passwords in browser cookies",
            "Every Ethereum node runs the compiled bytecode deterministically in an isolated sandbox",
            "It bypasses transaction fees for all write functions",
          ],
          correctIndex: 1,
          explanation:
            "The Ethereum Virtual Machine (EVM) executes deterministic compiled contract bytecode identically across every validator node.",
        },
      },
      {
        id: "cs1-mod-2",
        title: "Module 2: Solidity Syntax & Variables",
        summary:
          "Master pragma directives, signed/unsigned integers, booleans, addresses, strings, bytes, state/local/global variables, constants, and operators.",
        lessons: MODULE_2_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_2_LESSONS,
        challengeSlugs: [
          "cs1-addition",
          "cs1-subtraction",
          "cs1-even-or-odd",
          "cs1-compare-two-numbers",
          "cs1-simple-calculator",
          "cs1-student-information",
          "cs1-public-private-variables",
        ],
        quiz: {
          prompt: "Which keyword makes a constant state variable assignable exactly once inside the deployment constructor?",
          options: ["constant", "immutable", "memory"],
          correctIndex: 1,
          explanation:
            "`immutable` variables can be set once at deployment time inside `constructor()`, saving gas compared to regular storage slots.",
        },
      },
      {
        id: "cs1-mod-3",
        title: "Module 3: Functions & Programming Logic",
        summary:
          "Write clean functions with visibility specifiers, view/pure mutability, conditionals, loops, constructors, modifiers, require/revert, and events.",
        lessons: MODULE_3_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_3_LESSONS,
        challengeSlugs: [
          "cs1-owner-constructor",
          "cs1-require-validation",
          "cs1-update-stored-value",
          "cs1-voting-eligibility",
          "cs1-view-function",
          "cs1-pure-function",
          "cs1-emit-an-event",
        ],
        quiz: {
          prompt: "When a `require(...)` check evaluates to false mid-function, what happens to storage updates made earlier in that call?",
          options: [
            "All state mutations roll back cleanly and unused gas is refunded",
            "Storage writes stay committed while an empty event fires",
            "The function converts to `pure` mode automatically",
          ],
          correctIndex: 0,
          explanation:
            "`require` aborts execution and atomically reverts all state mutations from the transaction.",
        },
      },
      {
        id: "cs1-mod-4",
        title: "Module 4: Solidity Data Structures",
        summary:
          "Model real-world Web3 state using fixed/dynamic arrays, mappings, nested mappings, structs, enums, and EVM data locations (`storage`, `memory`, `calldata`).",
        lessons: MODULE_4_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_4_LESSONS,
        challengeSlugs: [
          "cs1-enum-order-status",
          "cs1-student-marks-array",
          "cs1-dynamic-array-insertion",
          "cs1-array-retrieval",
          "cs1-student-id-mapping",
          "cs1-student-struct",
          "cs1-wallet-balance-mapping",
          "cs1-attendance-manager",
          "cs1-product-inventory",
          "cs1-library-management",
          "cs1-employee-records",
        ],
        quiz: {
          prompt: "Which data location is the cheapest read-only choice for array/string inputs passed to `external` functions?",
          options: ["storage", "calldata", "memory"],
          correctIndex: 1,
          explanation:
            "`calldata` avoids allocating or copying inputs into EVM RAM, lowering gas costs on external functions.",
        },
      },
      {
        id: "cs1-mod-5",
        title: "Module 5: Intermediate Solidity",
        summary:
          "Compose modular systems with inheritance, virtual/override, abstract contracts, interfaces, libraries, custom errors, payable Ether transfers, receive/fallback, and external calls.",
        lessons: MODULE_5_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_5_LESSONS,
        challengeSlugs: [
          "cs1-basic-bank-account",
          "cs1-deposit-ether",
          "cs1-withdrawal",
          "cs1-owner-only-modifier",
          "cs1-inheritance",
          "cs1-interface-implementation",
          "cs1-receive-ether",
        ],
        quiz: {
          prompt: "Which special function runs when a contract receives plain ETH with empty calldata?",
          options: ["receive() external payable", "fallback() external", "constructor() payable"],
          correctIndex: 0,
          explanation:
            "`receive() external payable` handles direct plain Ether transfers carrying zero calldata.",
        },
      },
      {
        id: "cs1-mod-6",
        title: "Module 6: Smart Contract Security",
        summary:
          "Defend contracts against broken access control, reentrancy, integer arithmetic traps, front-running, unchecked external calls, DoS, and unsafe Ether payouts.",
        lessons: MODULE_6_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_6_LESSONS,
        challengeSlugs: [
          "cs1-safe-ether-transfer",
          "cs1-basic-erc20-token",
          "cs1-basic-erc721-nft",
        ],
        quiz: {
          prompt: "What ordering guarantees reentrancy safety inside an ETH withdrawal function?",
          options: [
            "Interactions -> Checks -> Effects",
            "Checks -> Effects -> Interactions (CEI)",
            "Using `.send()` without checking its boolean return",
          ],
          correctIndex: 1,
          explanation:
            "Validating conditions first, updating balances second, and performing external `.call` transfers last prevents recursive balance drains.",
        },
      },
      {
        id: "cs1-mod-7",
        title: "Module 7: Development Environment & Deployment",
        summary:
          "Compile contracts with `solc`, work comfortably in Remix IDE, deploy locally and to testnets via MetaMask, read state vs broadcast txs, analyze gas, and write tests.",
        lessons: MODULE_7_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_7_LESSONS,
        challengeSlugs: [
          "cs1-crowdfunding",
          "cs1-voting-contract",
          "cs1-donation-manager",
          "cs1-expense-tracker",
        ],
        quiz: {
          prompt: "Why do `view` calls from a frontend wallet cost zero ETH gas?",
          options: [
            "The Ethereum Foundation subsidizes `view` state mutations",
            "Off-chain `eth_call` reads run locally on a single RPC node without broadcasting a transaction",
            "`view` functions skip bytecode compilation",
          ],
          correctIndex: 1,
          explanation:
            "Purely read-only calls (`view`/`pure`) don't change global consensus state and never enter the mempool.",
        },
      },
      {
        id: "cs1-mod-8",
        title: "Module 8: Real-World Smart Contract Projects",
        summary:
          "Design and build end-to-end production contracts: Student Registration, Decentralized Voting, Certificate Verification, Crowdfunding, and Product Ownership Registry.",
        lessons: MODULE_8_LESSONS.map((l) => l.title),
        detailedLessons: MODULE_8_LESSONS,
        challengeSlugs: [
          "cs1-certificate-verification",
          "cs1-decentralized-student-records",
          "cs1-crowdfunding-platform",
          "cs1-product-ownership-registry",
          "cs1-civic-complaint-registration",
          "cs1-mini-web3-backend",
        ],
        quiz: {
          prompt: "Why do Certificate Verification and Product Registries key records by ID/hash inside a `mapping`?",
          options: [
            "To guarantee O(1) constant-gas verification lookups regardless of registry scale",
            "Because arrays cannot store structs in Solidity",
            "Because mappings automatically encrypt private strings",
          ],
          correctIndex: 0,
          explanation:
            "Hash-based storage mappings provide constant-time direct slot reads instead of expensive loops over growing arrays.",
        },
      },
    ],
  },
  {
    slug: "near-typescript-academy",
    title: "NEAR Smart Contract Academy (TypeScript)",
    trackType: "ecosystem",
    ecosystemId: "near",
    language: "TypeScript",
    difficulty: "Beginner → Hard",
    estimatedHours: 8,
    prerequisites: ["programming-from-zero"],
    description:
      "Build NEAR contracts using `near-sdk-js`, named accounts, LookupMap storage, DAO voting, and async cross-contract callback safety.",
    modules: [
      {
        id: "mod-near-basics",
        title: "Module 1: NEAR State & Context Attribution",
        summary: "Use `near.predecessorAccountId()` safely and manage contract state.",
        lessons: [
          "Named accounts (alice.testnet) and access keys",
          "Signer vs Predecessor in cross-contract calls",
        ],
        challengeSlugs: ["near-first-variable-storage", "near-counter-contract", "near-ft-escrow"],
        quiz: {
          prompt: "Which account ID should a NEAR contract check to authorize an immediate caller?",
          options: [
            "near.signerAccountId()",
            "near.predecessorAccountId()",
            "near.currentAccountId()",
          ],
          correctIndex: 1,
          explanation:
            "`predecessorAccountId` is the immediate caller; trusting `signerAccountId` allows a malicious intermediate contract to relay a user's signature.",
        },
      },
      {
        id: "mod-near-security",
        title: "Module 2: DAO Quorum & Callback Rollback",
        summary: "Handle asynchronous receipt failures without corrupting contract balances.",
        lessons: [
          "Async promises and `#[private]` callback guards",
          "Reverting state changes when a cross-contract promise fails",
        ],
        challengeSlugs: ["near-dao-voting", "near-signer-predecessor-bypass", "near-callback-rollback-guard"],
        quiz: {
          prompt: "In NEAR's asynchronous execution model, what happens if a cross-contract promise fails?",
          options: [
            "The caller's earlier state changes are automatically rolled back",
            "The caller's earlier state changes persist; a callback must inspect the promise result and compensate",
            "The entire shard halts",
          ],
          correctIndex: 1,
          explanation:
            "NEAR receipts execute asynchronously across blocks, so state mutations before a promise are already committed unless handled in a callback.",
        },
      },
    ],
  },
  {
    slug: "cross-language-evm-vs-near",
    title: "Cross-Language: EVM Solidity vs NEAR TypeScript",
    trackType: "cross-language",
    ecosystemId: "ethereum-evm",
    language: "Solidity + TypeScript",
    difficulty: "Beginner → Intermediate",
    estimatedHours: 5,
    prerequisites: ["programming-from-zero"],
    description:
      "Compare identical engineering objectives implemented in synchronous EVM Solidity and asynchronous NEAR TypeScript.",
    modules: [
      {
        id: "mod-xlang-state",
        title: "Module 1: Storage, Auth & Execution Semantics",
        summary: "Contrast EVM synchronous calls with NEAR asynchronous receipts on identical problems.",
        lessons: [
          "State storage: 256-bit slots vs NEAR key-value trie",
          "Auth: `msg.sender` vs `near.predecessorAccountId()`",
        ],
        challengeSlugs: [
          "first-variable-storage",
          "near-first-variable-storage",
          "simple-calculator-functions",
          "near-simple-calculator-functions",
        ],
        quiz: {
          prompt: "What is the closest NEAR equivalent to Solidity's `msg.sender`?",
          options: [
            "near.signerAccountId()",
            "near.predecessorAccountId()",
            "near.blockTimestamp()",
          ],
          correctIndex: 1,
          explanation:
            "`predecessorAccountId` identifies the direct caller of the current contract execution, just like `msg.sender` in the EVM.",
        },
      },
    ],
  },
  {
    slug: "defi-protocol-engineering",
    title: "DeFi & Financial Protocol Engineering",
    trackType: "specialization",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Intermediate → Hard",
    estimatedHours: 12,
    prerequisites: ["solidity-engineering-academy"],
    description:
      "Engineer constant-product AMMs, ERC-4626 tokenized vaults, linear Dutch auctions, and EIP-3156 flash lenders.",
    modules: [
      {
        id: "mod-defi-amm-vaults",
        title: "Module 1: AMMs & Tokenized Vaults",
        summary: "Implement x*y=k swaps and ERC-4626 share accounting with rounding protection.",
        lessons: [
          "Constant-product invariant and swap fee math",
          "ERC-4626 first-depositor inflation defense",
        ],
        challengeSlugs: ["linear-vesting-cliff", "constant-product-amm", "erc4626-tokenized-vault"],
        quiz: {
          prompt: "In an ERC-4626 vault, which direction should `previewDeposit` round?",
          options: [
            "Round down (fewer shares minted to depositor)",
            "Round up (more shares minted to depositor)",
            "Round to nearest integer",
          ],
          correctIndex: 0,
          explanation:
            "Vaults always round in favor of existing shareholders: round down shares minted on deposit, round up shares burned on withdraw.",
        },
      },
      {
        id: "mod-defi-auctions-flash",
        title: "Module 2: Auctions & Flash Loans",
        summary: "Build time-decay auctions and atomic EIP-3156 flash loan callbacks.",
        lessons: [
          "Linear price decay & excess ETH refund",
          "EIP-3156 callback magic return value & principal+fee check",
        ],
        challengeSlugs: ["dutch-auction-engine", "flash-lender-eip3156"],
        quiz: {
          prompt: "What invariant must an EIP-3156 flash lender enforce after `onFlashLoan` returns?",
          options: [
            "The borrower emitted a Transfer event",
            "The lender's token balance is at least `balanceBefore + fee` and the magic return constant matched",
            "msg.sender == tx.origin",
          ],
          correctIndex: 1,
          explanation:
            "Validating both the EIP-3156 magic return value and the post-callback balance ensures atomic repayment.",
        },
      },
    ],
  },
  {
    slug: "security-defense-arena",
    title: "Smart Contract Security & Exploit Defense",
    trackType: "specialization",
    ecosystemId: "ethereum-evm",
    language: "Solidity",
    difficulty: "Intermediate → Legend",
    estimatedHours: 14,
    prerequisites: ["solidity-engineering-academy"],
    description:
      "Diagnose and patch reentrancy, tx.origin bypasses, signature replay, flash-loan governance attacks, and read-only oracle exploits.",
    modules: [
      {
        id: "mod-sec-core",
        title: "Module 1: Auth, Reentrancy & Replay",
        summary: "Patch classic authorization and state-ordering vulnerabilities.",
        lessons: [
          "Why tx.origin enables phishing relays",
          "Checks-Effects-Interactions & ReentrancyGuard",
          "EIP-712 domain separation & nonce consumption",
        ],
        challengeSlugs: ["tx-origin-auth-bypass", "reentrancy-vault-defense", "signature-replay-escrow"],
        quiz: {
          prompt: "Which pattern prevents single-function reentrancy even without a mutex modifier?",
          options: [
            "Checks-Effects-Interactions (updating state before external calls)",
            "Using `transfer()` instead of `call()`",
            "Making the function `payable`",
          ],
          correctIndex: 0,
          explanation:
            "Updating balances before any external call ensures a re-entering call sees the updated state.",
        },
      },
      {
        id: "mod-sec-advanced",
        title: "Module 2: Flash-Loan Governance & Read-Only Reentrancy",
        summary: "Defend against single-block voting spikes and stale LP price reads.",
        lessons: [
          "Snapshot voting power before proposal creation",
          "Guarding view functions against mid-execution LP reserve distortion",
        ],
        challengeSlugs: ["flash-loan-governance-guard", "read-only-reentrancy-oracle"],
        quiz: {
          prompt: "How does read-only reentrancy exploit an external protocol?",
          options: [
            "By mutating a `view` function's storage",
            "By reading a protocol's `view` price/share function mid-callback while internal state is temporarily inconsistent",
            "By overflowing `block.timestamp`",
          ],
          correctIndex: 1,
          explanation:
            "Even if a state-mutating function is protected, a third-party protocol reading a `view` getter during an ETH callback can observe distorted reserves/supply.",
        },
      },
    ],
  },
  ...LANGUAGE_COURSES,
  ...ECOSYSTEM_COURSES,
];

export function getAcademyCourseBySlug(slug: string): AcademyCourse | undefined {
  return ACADEMY_COURSES.find((c) => c.slug === slug);
}
