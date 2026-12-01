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
  prerequisites: readonly string[];
  description: string;
  modules: readonly AcademyModule[];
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
];

export function getAcademyCourseBySlug(slug: string): AcademyCourse | undefined {
  return ACADEMY_COURSES.find((c) => c.slug === slug);
}
