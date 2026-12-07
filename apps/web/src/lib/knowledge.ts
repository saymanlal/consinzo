export interface KnowledgeSection {
  heading: string;
  content: string;
  codeExample?: string;
}

export interface KnowledgeEntry {
  slug: string;
  ecosystemId: string;
  entryType: "language" | "compiler" | "sdk" | "framework" | "standard" | "protocol" | "tool";
  title: string;
  summary: string;
  /** One or two plain sentences for a reader who is new to Web3. Shown before the technical summary. */
  plainSummary?: string;
  /** A short everyday comparison that makes the idea stick. */
  analogy?: string;
  source: string;
  sourceUrl: string;
  applicableVersion: string;
  lastVerifiedAt: string;
  reviewStatus: "verified" | "draft" | "needs_update";
  bodySections: readonly KnowledgeSection[];
  relatedChallengeSlugs: readonly string[];
}

export interface ProtocolLabSpec {
  slug: string;
  title: string;
  category: string;
  summary: string;
  architectureSteps: readonly string[];
  invariants: readonly string[];
  linkedChallengeSlug?: string;
}

export interface LearningPathSpec {
  slug: string;
  title: string;
  ecosystemId: string;
  difficulty: string;
  description: string;
  challengeSlugs: readonly string[];
}

export const KNOWLEDGE_ENTRIES: readonly KnowledgeEntry[] = [
  {
    slug: "solidity-0-8-arithmetic",
    plainSummary:
      "Numbers in a smart contract have a maximum size. Modern Solidity stops the program when a number would go past that limit, instead of silently wrapping around to a wrong value.",
    analogy: "Like a car odometer that refuses to roll over from 999,999 back to 0.",
    ecosystemId: "ethereum-evm",
    entryType: "language",
    title: "Solidity 0.8.x Checked Arithmetic & Unchecked Blocks",
    summary:
      "Solidity ^0.8.0 enforces automatic overflow/underflow panics (Panic(0x11)) on integer math by default, making unchecked{} strictly an intentional gas optimization after explicit bounds proofs.",
    source: "Solidity Language Documentation",
    sourceUrl: "https://docs.soliditylang.org/en/v0.8.28/",
    applicableVersion: "solc 0.8.28",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Default Checked Arithmetic vs Unchecked Gas Optimization",
        content:
          "Starting in Solidity 0.8.0, all unsigned and signed arithmetic reverts via Panic(0x11) on overflow or underflow. Only place increments or subtractions inside unchecked { ... } after establishing an invariant such as if (balance < amount) revert InsufficientBalance();.",
        codeExample: `if (balances[msg.sender] < amount) revert InsufficientBalance();\nunchecked {\n    balances[msg.sender] -= amount;\n}`,
      },
      {
        heading: "Precision Loss & Multiplication Before Division",
        content:
          "Integer division in the EVM truncates toward zero. Always perform multiplications before divisions (for example (amount * feeBps) / 10_000) and guard zero denominators to avoid silent zero-fee or zero-share rounding bugs.",
      },
    ],
    relatedChallengeSlugs: ["erc20-token-vault", "precision-loss-staking", "unsafe-downcast-guard"],
  },
  {
    slug: "eip-4626-tokenized-vaults",
    plainSummary:
      "A vault is a shared pot: you put tokens in and get 'shares' that prove how much of the pot is yours. This standard makes every vault work the same way, and this note shows the trick an attacker uses to cheat the first depositors.",
    analogy: "Like a shared savings jar where each person holds tickets for their part of the jar.",
    ecosystemId: "ethereum-evm",
    entryType: "standard",
    title: "EIP-4626 Tokenized Vaults & Inflation Attack Mitigation",
    summary:
      "ERC-4626 standardizes yield-bearing share vaults. Naive share math (assets * totalSupply / totalAssets) is vulnerable to first-depositor donation inflation unless virtual offset shares or internal asset accounting are used.",
    source: "Ethereum EIPs — EIP-4626",
    sourceUrl: "https://eips.ethereum.org/EIPS/eip-4626",
    applicableVersion: "Final",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "First-Depositor Share Inflation Mechanics",
        content:
          "An attacker deposits 1 wei for 1 share, transfers 10,000 underlying tokens directly into the vault, and causes subsequent depositors under 10,001 tokens to round down to 0 minted shares.",
      },
      {
        heading: "Virtual Shares Offset & Rounding Direction",
        content:
          "Per EIP-4626, deposit() and redeem() should round down (favoring the vault), while mint() and withdraw() round up. Adding a virtual offset to totalSupply and totalAssets prevents single-wei exchange-rate manipulation.",
        codeExample: `uint256 shares = assets.mulDiv(totalSupply() + 10 ** decimalsOffset, totalAssets() + 1, Math.Rounding.Floor);`,
      },
    ],
    relatedChallengeSlugs: ["erc4626-tokenized-vault", "constant-product-amm"],
  },
  {
    slug: "foundry-cheatcodes-vm",
    plainSummary:
      "Before a contract goes live you test it on a pretend blockchain. Foundry gives you special commands to act as any user, give out test money and jump forward in time, so you can rehearse attacks safely.",
    analogy: "Like a flight simulator for smart contracts.",
    ecosystemId: "ethereum-evm",
    entryType: "framework",
    title: "Foundry-Style Testing & Deterministic EVM Cheatcodes",
    summary:
      "Contract-based Solidity testing using vm.prank, vm.deal, vm.warp, and vm.expectRevert enables reproducible adversarial exploit reproduction and invariant validation.",
    source: "Foundry Book",
    sourceUrl: "https://book.getfoundry.sh/",
    applicableVersion: "forge-std compatible",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Caller, ETH Balance, and Timestamp Manipulation",
        content:
          "Use vm.prank(attacker) to impersonate external EOAs on the next external call, vm.deal(user, amount) to seed ETH balances cleanly, and vm.warp(nextTimestamp) to advance block.timestamp across timelocks and vesting cliffs.",
      },
      {
        heading: "Verifying Expected Reverts",
        content:
          "Assert security boundaries positively by prefixing unauthorized or invalid calls with vm.expectRevert(...) rather than assuming happy-path tests cover access control.",
        codeExample: `vm.prank(attacker);\nvm.expectRevert();\nvault.withdraw(1 ether);`,
      },
    ],
    relatedChallengeSlugs: ["reentrancy-vault-defense", "timelock-governance"],
  },
  {
    slug: "near-js-sdk-account-model",
    plainSummary:
      "On NEAR, accounts have readable names like alice.near instead of long codes. This note explains how a contract can tell who is really calling it, and how it stores data.",
    analogy: "Like checking who handed you the letter, not only whose name is signed at the bottom.",
    ecosystemId: "near",
    entryType: "sdk",
    title: "NEAR Account Model, Predecessor Attribution & LookupMap Storage",
    summary:
      "NEAR uses human-readable named accounts, sharded async execution, and trie-backed collections (LookupMap). Access control must authenticate near.predecessorAccountId() rather than signerAccountId().",
    source: "NEAR Protocol Documentation",
    sourceUrl: "https://docs.near.org/build/smart-contracts/anatomy/anatomy",
    applicableVersion: "near-sdk-js 2.x",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Predecessor vs Signer Account ID",
        content:
          "signerAccountId() identifies the EOA that signed the originating transaction, whereas predecessorAccountId() identifies the immediate contract or account invoking the current method. Checking signer allows malicious intermediary contracts to spoof authorization (identical to Ethereum tx.origin).",
        codeExample: `const caller = near.predecessorAccountId();\nassert(caller === this.owner, "Unauthorized: owner only");`,
      },
      {
        heading: "Deterministic Trie Collections & YoctoNEAR",
        content:
          "Balances and deposits use bigint in yoctoNEAR (10^24 per NEAR). Store dynamic key/value records in LookupMap with explicit prefix strings so storage keys never collide across state fields.",
      },
    ],
    relatedChallengeSlugs: [
      "near-counter-contract",
      "near-ft-escrow",
      "near-dao-voting",
      "near-signer-predecessor-bypass",
      "near-callback-rollback-guard",
      "near-nep141-ft",
    ],
  },
  {
    slug: "solana-pda-signer-verification",
    plainSummary:
      "A Solana program does not hold its own data. The caller hands it the data accounts to work on, so the program must check that each one is genuine before trusting it.",
    analogy: "Like a bank teller who checks every document you hand over instead of assuming it is real.",
    ecosystemId: "solana",
    entryType: "protocol",
    title: "Solana Account Validation, PDAs & Anchor Security Constraints",
    summary:
      "Solana separates stateless program bytecode from externally passed accounts. Every instruction must explicitly verify account ownership, signer flags, and canonical PDA bump seeds.",
    source: "Solana & Anchor Documentation",
    sourceUrl: "https://www.anchor-lang.com/docs",
    applicableVersion: "Anchor 0.30.x",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Canonical PDA Derivation & Owner Checks",
        content:
          "Because callers pass arbitrary AccountInfo references into instructions, failing to constrain account.owner == program_id or omitting PDA seed checks lets attackers substitute spoofed state accounts.",
        codeExample: `#[account(\n  mut,\n  seeds = [b"escrow", authority.key().as_ref()],\n  bump\n)]\npub escrow: Account<'info, EscrowState>,`,
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "cosmos-cosmwasm-actor-model",
    plainSummary:
      "Cosmos contracts talk to each other by sending messages and waiting for a reply, instead of calling straight into each other's code. That removes a whole family of bugs.",
    analogy: "Like sending a letter and waiting for the answer, instead of walking into someone's office mid-task.",
    ecosystemId: "cosmos",
    entryType: "framework",
    title: "CosmWasm Actor Model & Reply/SubMsg Isolation",
    summary:
      "CosmWasm contracts execute in a WebAssembly VM using explicit InstantiateMsg, ExecuteMsg, and QueryMsg JSON schemas and actor-style asynchronous SubMsg replies instead of shared reentrant callbacks.",
    source: "CosmWasm Book",
    sourceUrl: "https://book.cosmwasm.com/",
    applicableVersion: "cosmwasm-std 2.1",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Checks-Effects-Responses in CosmWasm",
        content:
          "CosmWasm commits contract storage updates from DepsMut before dispatching returned BankMsg or WasmMsg responses, structurally reducing synchronous reentrancy while still requiring careful handling of SubMsg reply state.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "sui-object-ownership-move",
    plainSummary:
      "On Sui, everything on chain is an object that someone owns, like a coin or a game item. The Move language makes it impossible to copy or lose such an object by accident.",
    analogy: "Like a physical coin: it can be handed over, but never photocopied.",
    ecosystemId: "sui",
    entryType: "language",
    title: "Sui Move Object Ownership & Linear Resource Abilities",
    summary:
      "Sui Move represents on-chain state as typed objects with key, store, copy, and drop abilities, enabling parallel transaction execution for owned objects and explicit consensus only for shared objects.",
    source: "Sui Move Documentation",
    sourceUrl: "https://docs.sui.io/concepts/sui-move-concepts",
    applicableVersion: "Sui Move 2024",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Linear Asset Guarantees",
        content:
          "Assets lacking copy and drop abilities cannot be implicitly duplicated or silently discarded at compile time, eliminating whole classes of accounting double-spend bugs.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "aptos-account-resources-move",
    plainSummary:
      "On Aptos, your assets are stored inside your own account, not inside a big shared contract. Code can only change them when you sign for it.",
    analogy: "Like keeping valuables in your own locker instead of one shared warehouse.",
    ecosystemId: "aptos",
    entryType: "language",
    title: "Aptos Account-Resource Storage & Signer Capabilities",
    summary:
      "Aptos stores Move resources directly under account addresses via move_to and borrow_global_mut, separating global table storage from caller &signer authorization.",
    source: "Aptos Developer Documentation",
    sourceUrl: "https://aptos.dev/en/build/smart-contracts",
    applicableVersion: "Aptos CLI 4.x",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Resource Groups & Signer Refs",
        content:
          "Privileged account actions take &signer (non-forgeable by unauthenticated callers) and verify explicit acquires annotations at compile time.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "starknet-cairo-felt-storage",
    plainSummary:
      "Starknet runs programs off the main chain and then posts a small mathematical proof that they ran correctly. Cairo is the language built to make those proofs possible.",
    analogy: "Like showing a stamped receipt instead of making everyone redo your maths.",
    ecosystemId: "starknet",
    entryType: "compiler",
    title: "Starknet Cairo ZK-Provable Execution & felt252 Arithmetic",
    summary:
      "Cairo compiles smart contracts to Sierra intermediate representation and STARK-provable CASM traces, using finite-field felt252 primes alongside overflow-checked u128/u256 types.",
    source: "Cairo Book",
    sourceUrl: "https://book.cairo-lang.org/",
    applicableVersion: "Scarb 2.8 / Cairo 2",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Sierra Safety Layer & Storage Components",
        content:
          "Unlike raw felt252 modular field wraparound, explicit u128/u256 types verify range bounds inside ZK constraints, while Sierra guarantees every valid Cairo program produces provable non-failing traces.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "cardano-eutxo-aiken-validators",
    plainSummary:
      "On Cardano, money sits in separate 'boxes' rather than account balances. A small script on each box answers one question: is this transaction allowed to open it?",
    analogy: "Like a lock on each cash envelope that only opens under written conditions.",
    ecosystemId: "cardano",
    entryType: "language",
    title: "Cardano eUTXO Datum/Redeemer Validation with Aiken",
    summary:
      "Cardano validators are pure predicates (Datum, Redeemer, ScriptContext) -> Bool verifying whether a transaction spending an unspent UTXO satisfies conservation and authorization rules.",
    source: "Aiken Language Documentation",
    sourceUrl: "https://aiken-lang.org/language-tour/hello-world",
    applicableVersion: "Aiken v1.1",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Preventing Double Satisfaction in eUTXO",
        content:
          "When multiple script UTXOs are spent in the same transaction, each validator must bind its expected output datum/value specifically to its own continuing OutputReference to prevent double-satisfaction exploits.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "algorand-avm-pyteal-inner-txns",
    plainSummary:
      "Algorand lets you write contracts in Python and bundle several transfers so that they all succeed together or all fail together.",
    analogy: "Like a trade where both people hand over their items at the same moment, or nobody does.",
    ecosystemId: "algorand",
    entryType: "tool",
    title: "Algorand Virtual Machine (AVM) & Atomic Group Transactions",
    summary:
      "Algorand combines stateful TEAL applications compiled from Python (Puya/Algorand Python) with native Layer-1 atomic transaction groups and ASA asset opt-in invariants.",
    source: "Algorand Developer Portal",
    sourceUrl: "https://developer.algorand.org/docs/get-details/dapps/smart-contracts/",
    applicableVersion: "AlgoKit 2.4",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Group Transaction Size & Rekey Safety",
        content:
          "Always verify Global.group_size and every transaction's RekeyTo == Global.zero_address and CloseRemainderTo == Global.zero_address unless explicitly closing out.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "tezos-michelson-ligo-callbacks",
    plainSummary:
      "On Tezos, when a contract wants to call another contract, the call is queued and runs after the current one finishes. This ordering changes how you write safe code.",
    analogy: "Like finishing your own task before the next person in the queue starts theirs.",
    ecosystemId: "tezos",
    entryType: "compiler",
    title: "Tezos Michelson Stack VM & LIGO Safe Operation Ordering",
    summary:
      "Tezos smart contracts execute in Michelson and emit delayed internal operations evaluated in FIFO/breadth-first order rather than arbitrary mid-function external calls.",
    source: "Tezos & LIGO Documentation",
    sourceUrl: "https://ligolang.org/docs/intro/introduction",
    applicableVersion: "LIGO 1.x",
    lastVerifiedAt: "2026-11-27",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Operations List & Ticket Linearity",
        content:
          "Every entrypoint returns a pair (operation list * storage). Because storage mutations are returned alongside emitted operations rather than interleaved around external calls, ticket linearity and storage ordering prevent classic callbacks.",
      },
    ],
    relatedChallengeSlugs: [],
  },
  {
    slug: "consensus-finality-pos",
    plainSummary:
      "Thousands of computers must agree on one history of transactions. Proof of Stake makes them put money down as a deposit, and 'finality' is the moment a transaction can no longer be undone.",
    analogy: "Like a vote where each voter loses their deposit if caught cheating.",
    ecosystemId: "ethereum-evm",
    entryType: "protocol",
    title: "Proof of Stake Consensus, Fork Choice & Finality",
    summary:
      "How BFT-style finality gadgets (Casper FFG) and fork-choice rules (LMD-GHOST) prevent chain reorganizations once supermajority validator attestations finalize a checkpoint.",
    source: "Ethereum Consensus Specifications",
    sourceUrl: "https://ethereum.org/en/developers/docs/consensus-mechanisms/pos/",
    applicableVersion: "Deneb / Electra",
    lastVerifiedAt: "2026-12-01",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Probabilistic vs Economic Finality",
        content:
          "Under LMD-GHOST, recent blocks can still be reorganized if an attacker temporarily withholds attestations. Once 2/3 of staked ETH attests to two consecutive epoch checkpoints, Casper FFG finalizes the checkpoint — reverting it requires slashing at least 1/3 of all staked validators.",
      },
    ],
    relatedChallengeSlugs: ["checkpoint-bridge-validator-rotation"],
  },
  {
    slug: "cross-chain-messaging-replay",
    plainSummary:
      "Blockchains cannot see each other. To move something between two chains a message is carried across, and it must be checked carefully so that nobody can fake it or use it twice.",
    analogy: "Like a cheque: it must be genuine, and it must only be cashed once.",
    ecosystemId: "ethereum-evm",
    entryType: "protocol",
    title: "Cross-Chain Message Authentication & Replay Protection",
    summary:
      "Blockchains cannot natively read another chain's state. Relayed messages require source chain ID, sender domain, monotonic nonces, and verified consensus/light-client proofs.",
    source: "Cross-Chain Security Best Practices",
    sourceUrl: "https://ethereum.org/en/developers/docs/bridges/",
    applicableVersion: "2026",
    lastVerifiedAt: "2026-12-01",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Domain Separation & Processed Message Tracking",
        content:
          "Every cross-chain message hash must bind (sourceChainId, sourceSender, destinationChainId, destinationReceiver, nonce, payload). Mark the messageId as executed before invoking external target contracts.",
        codeExample: `bytes32 messageId = keccak256(abi.encode(srcChainId, srcSender, block.chainid, address(this), nonce, payload));\nif (processed[messageId]) revert AlreadyExecuted(messageId);\nprocessed[messageId] = true;`,
      },
    ],
    relatedChallengeSlugs: ["cross-chain-message-guard", "cross-chain-governance-receiver", "canonical-token-bridge-router"],
  },
  {
    slug: "merkle-trees-inclusion-proofs",
    plainSummary:
      "A Merkle tree squeezes a huge list into one short fingerprint. Later, anyone can prove that an item is on the list by showing only a few small pieces, not the whole list.",
    analogy: "Like proving your name is on a guest list without showing the whole list.",
    ecosystemId: "ethereum-evm",
    entryType: "standard",
    title: "Merkle Trees, Second-Preimage Defense & Inclusion Proofs",
    summary:
      "Commit to large allowlists or state snapshots in a single 32-byte root and verify O(log N) membership proofs on-chain while defending against leaf-vs-node hash collisions.",
    source: "OpenZeppelin MerkleProof & Bitcoin/Ethereum Trees",
    sourceUrl: "https://docs.openzeppelin.com/contracts/5.x/api/utils#MerkleProof",
    applicableVersion: "OZ 5.x",
    lastVerifiedAt: "2026-12-01",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Double-Hashing Leaves Against Second-Preimage Attacks",
        content:
          "If leaf hashes are 64 bytes (matching two concatenated 32-byte child hashes), an attacker can submit an internal tree node as a leaf proof. Double-hashing leaves (keccak256(bytes.concat(keccak256(abi.encode(account, amount))))) eliminates this ambiguity.",
      },
    ],
    relatedChallengeSlugs: ["merkle-airdrop-claim", "merkle-leaf-node-confusion", "sparse-merkle-proof-verifier"],
  },
  {
    slug: "zero-knowledge-arithmetic-circuits",
    plainSummary:
      "A zero-knowledge proof lets you prove a statement is true without revealing your secret data. The rules of the proof are written as a 'circuit', and a missing rule lets a cheater pass.",
    analogy: "Like proving you know a password without ever saying it out loud.",
    ecosystemId: "starknet",
    entryType: "protocol",
    title: "Zero-Knowledge Arithmetic Circuits & Under-Constrained Bugs",
    summary:
      "ZK circuits express computation as polynomial constraints over a prime field. Separating witness computation from constraint enforcement is the #1 source of soundness bugs.",
    source: "ZK Security & Noir / Circom Specifications",
    sourceUrl: "https://noir-lang.org/docs/",
    applicableVersion: "ACIR / R1CS",
    lastVerifiedAt: "2026-12-01",
    reviewStatus: "verified",
    bodySections: [
      {
        heading: "Assignment vs Constraint",
        content:
          "In R1CS/Circom, `<--` computes a witness value off-chain without adding a constraint, while `===` enforces the algebraic equation in the proof. Every non-deterministic witness hint must be fully constrained, including range checks against field wraparound.",
      },
    ],
    relatedChallengeSlugs: ["sparse-merkle-proof-verifier"],
  },
];

export function getKnowledgeEntryBySlug(slug: string): KnowledgeEntry | undefined {
  return KNOWLEDGE_ENTRIES.find((entry) => entry.slug === slug);
}

export const PROTOCOL_LABS: readonly ProtocolLabSpec[] = [
  {
    slug: "constant-product-amm",
    title: "Constant-Product AMM (x·y = k)",
    category: "DEX & Liquidity Math",
    summary:
      "Explore invariant pricing, swap fees, liquidity mint/burn proportionality, and slippage enforcement with deterministic fixed-point integer rounding.",
    architectureSteps: [
      "Sync reserves strictly from internal tracked state rather than spot token balance alone.",
      "Apply swap fee before enforcing x' · y' >= x · y invariant.",
      "Require caller-provided minimum output (minAmountOut) to neutralize sandwich attacks.",
    ],
    invariants: [
      "Reserve product k never decreases across swaps",
      "First LP mint locks MINIMUM_LIQUIDITY or seeds proportional sqrt(x·y)",
      "Fee-on-transfer discrepancies detected via actual balance delta",
    ],
    linkedChallengeSlug: "constant-product-amm",
  },
  {
    slug: "erc4626-tokenized-vault",
    title: "ERC-4626 Tokenized Vault",
    category: "Yield & Vault Accounting",
    summary:
      "Standardized share-to-asset vault accounting with deterministic rounding directions and defense against first-depositor inflation donations.",
    architectureSteps: [
      "Compute previewDeposit rounding down and previewWithdraw rounding up.",
      "Track or offset virtual shares/assets so 1-wei donations cannot zero out victim shares.",
      "Update shares and emit Deposit/Withdraw events cleanly before external token transfers.",
    ],
    invariants: [
      "No user can extract more underlying assets than proportional share ownership",
      "Zero-share deposits above minimum dust revert or stay strictly protected",
    ],
    linkedChallengeSlug: "erc4626-tokenized-vault",
  },
  {
    slug: "dutch-auction-engine",
    title: "Dutch Auction Price Decay Engine",
    category: "Auction & Clearing",
    summary:
      "Linear time-decay clearing auction that computes exact block-timestamp unit prices, collects payment, and refunds excess ETH safely.",
    architectureSteps: [
      "Clamp elapsed time cleanly to [0, duration] after auction start.",
      "Compute price = startPrice - ((startPrice - reservePrice) * elapsed) / duration.",
      "Verify msg.value >= cost and refund msg.value - cost immediately.",
    ],
    invariants: [
      "Clearing price monotonically decreases until hitting reserve floor",
      "Contract never retains unrefunded bidder overpayment",
    ],
    linkedChallengeSlug: "dutch-auction-engine",
  },
  {
    slug: "flash-lender-eip3156",
    title: "EIP-3156 Flash Loan Engine",
    category: "Liquidity & Callbacks",
    summary:
      "Atomic uncollateralized borrowing requiring borrower callback execution and strict principal + fee repayment check within the same transaction.",
    architectureSteps: [
      "Snapshot balanceBefore and compute fee = flashFee(token, amount).",
      "Transfer tokens and call IERC3156FlashBorrower.onFlashLoan verifying magic return constant.",
      "Assert balanceAfter >= balanceBefore + fee and restrict arbitrary nested reentrancy.",
    ],
    invariants: [
      "Pool principal + fee never decreases by transaction end",
      "Magic keccak256('ERC3156FlashBorrower.onFlashLoan') strictly validated",
    ],
    linkedChallengeSlug: "flash-lender-eip3156",
  },
  {
    slug: "consensus-pos-finality",
    title: "PoS Consensus, Attestations & Checkpoint Finality",
    category: "Consensus & Networking",
    summary:
      "Model validator stake weights, 2/3 supermajority justification/finalization thresholds, and chain reorganization boundaries.",
    architectureSteps: [
      "Propose candidate block extending the heaviest attested head under LMD-GHOST.",
      "Collect validator attestations weighted by effective stake balance.",
      "Justify and finalize epoch checkpoint once >= 66.7% of active stake attests.",
    ],
    invariants: [
      "Two conflicting checkpoints cannot both finalize without >= 1/3 stake slashable",
      "Finalized history is immutable to non-slashed network partitions",
    ],
    linkedChallengeSlug: "checkpoint-bridge-validator-rotation",
  },
  {
    slug: "merkle-inclusion-proof-lab",
    title: "Merkle Tree & Inclusion Proof Verifier",
    category: "Cryptography & State",
    summary:
      "Construct binary Merkle trees from leaf commitments, generate O(log N) sibling paths, and verify membership while preventing internal-node leaf spoofing.",
    architectureSteps: [
      "Double-hash leaf payloads to separate leaf domain from 64-byte internal node preimages.",
      "Sort sibling pairs deterministically (or track left/right path bits) up to the root.",
      "Compare computed root against the immutable on-chain state commitment.",
    ],
    invariants: [
      "Modifying any byte of a leaf invalidates the root verification",
      "Internal tree nodes cannot be passed as valid leaf claims",
    ],
    linkedChallengeSlug: "merkle-airdrop-claim",
  },
  {
    slug: "cross-chain-messaging-lab",
    title: "Cross-Chain Message Authentication & Replay Guard",
    category: "Cross-Chain Engineering",
    summary:
      "Authenticate relayed cross-chain payloads with domain separation, source-chain sender binding, and monotonic nonce replay protection.",
    architectureSteps: [
      "Bind sourceChainId, sourceSender, destinationChainId, nonce, and payload into messageId.",
      "Verify validator/relayer signatures or light-client state proof on destination.",
      "Mark messageId as consumed before executing destination call.",
    ],
    invariants: [
      "No valid message can be replayed on the same or another destination chain",
      "Unauthorized source senders are rejected even with valid relayer signatures",
    ],
    linkedChallengeSlug: "cross-chain-governance-receiver",
  },
  {
    slug: "rollup-batching-da-lab",
    title: "Rollup Batch Settlement & Bridge Rate Limiting",
    category: "Layer 2 & Scaling",
    summary:
      "Batch L2 transactions into L1 data-availability commitments and enforce bridge outflow circuit breakers during anomalous settlement windows.",
    architectureSteps: [
      "Compress L2 state diffs and publish batch commitment to L1 DA layer.",
      "Track rolling-window net outflow across canonical bridge vaults.",
      "Pause withdrawals automatically if outflow exceeds configured epoch threshold.",
    ],
    invariants: [
      "Canonical bridge minted supply never exceeds locked L1 collateral",
      "Rate limiter bounds maximum loss per epoch window",
    ],
    linkedChallengeSlug: "canonical-token-bridge-router",
  },
];

export interface GlossaryTerm {
  term: string;
  category: string;
  definition: string;
  /** The same idea in everyday words. */
  plain?: string;
}

export const GLOSSARY_TERMS: readonly GlossaryTerm[] = [
  {
    term: "Finality",
    plain: "The point after which a transaction can never be undone.",
    category: "Consensus",
    definition:
      "The guarantee that a confirmed block or state transition cannot be reverted without breaking protocol consensus rules (e.g., slashing >= 1/3 of stake in PoS).",
  },
  {
    term: "Checks-Effects-Interactions (CEI)",
    plain: "Check the rules, update your own records, and only then pay out. In that order.",
    category: "Security",
    definition:
      "Contract ordering pattern that validates preconditions and updates internal state before making external calls, preventing reentrancy.",
  },
  {
    term: "Replay Protection",
    plain: "A way to make sure an approved message can be used only once, and only where it was meant for.",
    category: "Cross-Chain / Auth",
    definition:
      "Binding a signed or relayed message to a unique nonce, chain ID, and target contract address so it cannot be executed more than once or on another chain.",
  },
  {
    term: "eUTXO (Extended UTXO)",
    plain: "Cardano keeps money in separate 'boxes' with rules attached, instead of one balance per account.",
    category: "Architecture",
    definition:
      "Cardano's deterministic ledger model extending Bitcoin UTXOs with arbitrary data payloads (Datums) and validator scripts that inspect transaction context.",
  },
  {
    term: "PDA (Program Derived Address)",
    plain: "An account on Solana that a program controls by itself, with no private key anyone could steal.",
    category: "Solana",
    definition:
      "A deterministic Solana account address derived off the Ed25519 curve from seeds and a program ID, allowing programs to sign CPIs without a private key.",
  },
  {
    term: "Under-Constrained Circuit",
    plain: "A proof system that forgot one of its rules, so a cheater can pass the check.",
    category: "Zero-Knowledge",
    definition:
      "A ZK circuit soundness flaw where witness variables are assigned without sufficient algebraic constraints, allowing a malicious prover to forge proofs.",
  },
  {
    term: "TWAP Oracle",
    plain: "A price feed that uses the average price over time, so one sudden trade cannot fool it.",
    category: "DeFi",
    definition:
      "Time-Weighted Average Price accumulator that averages asset prices over multiple blocks, resisting single-transaction flash-loan spot manipulation.",
  },
  {
    term: "Storage Slot Collision",
    plain: "Two pieces of code writing to the same storage spot and overwriting each other's data.",
    category: "EVM / Proxies",
    definition:
      "A proxy upgradeability bug where the proxy and implementation contracts assign different state variables to the same 256-bit EVM storage slot.",
  },
];

export const LEARNING_PATHS: readonly LearningPathSpec[] = [
  {
    slug: "evm-solidity-core",
    title: "EVM & Solidity Core Engineering",
    ecosystemId: "ethereum-evm",
    difficulty: "Beginner → Intermediate",
    description:
      "Master ERC-20, ERC-721, Merkle verification, and multi-signature treasury patterns with real Solidity compilation and EVM execution.",
    challengeSlugs: [
      "erc20-token-vault",
      "erc721-royalty-nft",
      "merkle-airdrop-claim",
      "access-control-multisig",
    ],
  },
  {
    slug: "defi-protocol-engineering",
    title: "DeFi & Protocol Invariant Engineering",
    ecosystemId: "ethereum-evm",
    difficulty: "Intermediate → Hard",
    description:
      "Build production-grade constant-product AMMs, ERC-4626 vaults, flash lenders, and linear Dutch auctions from scratch.",
    challengeSlugs: [
      "linear-vesting-cliff",
      "dutch-auction-engine",
      "constant-product-amm",
      "erc4626-tokenized-vault",
      "flash-lender-eip3156",
    ],
  },
  {
    slug: "security-defense-arena",
    title: "Smart Contract Security & Exploit Defense",
    ecosystemId: "ethereum-evm",
    difficulty: "Intermediate → Hard",
    description:
      "Diagnose and patch real-world vulnerabilities including reentrancy, signature replay, flash-loan governance manipulation, and read-only oracle exploits.",
    challengeSlugs: [
      "tx-origin-auth-bypass",
      "reentrancy-vault-defense",
      "signature-replay-escrow",
      "flash-loan-governance-guard",
      "read-only-reentrancy-oracle",
    ],
  },
  {
    slug: "near-typescript-builder",
    title: "NEAR Smart Contract & Security Engineering (TypeScript)",
    ecosystemId: "near",
    difficulty: "Beginner → Hard",
    description:
      "Write and verify NEAR TypeScript contracts using predecessor attribution, LookupMap storage, DAO quorum mechanics, and async callback defense.",
    challengeSlugs: [
      "near-counter-contract",
      "near-ft-escrow",
      "near-dao-voting",
      "near-signer-predecessor-bypass",
      "near-callback-rollback-guard",
      "near-nep141-ft",
    ],
  },
];
