/**
 * Plain-language notes for each blockchain on the Ecosystems pages: what it is, what you
 * write, and one everyday comparison. The technical facts stay in the ecosystem registry;
 * this is the layer a newcomer reads first.
 */
export interface ChainGuide {
  /** A few words under the name. */
  tagline: string;
  /** What this blockchain is, for someone who has never used one. */
  what: string;
  /** What you write code in, and what that language feels like. */
  language: string;
  /** One everyday comparison. */
  analogy: string;
  /** What people mostly build on it. */
  goodFor: string;
  /** Brand accent used behind the logo. */
  color: string;
}

export const CHAIN_GUIDES: Record<string, ChainGuide> = {
  "ethereum-evm": {
    tagline: "The first chain that could run programs",
    what: "Ethereum is a shared computer run by thousands of people. Anyone can put a small program on it, called a smart contract, and nobody can secretly change it afterwards.",
    language: "Solidity. It looks a little like JavaScript and is the most used smart contract language.",
    analogy: "A public vending machine: the rules are fixed, and everyone can check them.",
    goodFor: "Tokens, lending and trading apps, NFTs. The best place to start.",
    color: "#627eea",
  },
  bnb: {
    tagline: "Ethereum-style chain with low fees",
    what: "BNB Chain works almost exactly like Ethereum, but each action costs less. Code written for Ethereum runs here with little or no change.",
    language: "Solidity, the same language as Ethereum.",
    analogy: "The same vending machine, in a cheaper shop.",
    goodFor: "Trading apps and games with many small payments.",
    color: "#f0b90b",
  },
  base: {
    tagline: "A fast lane built on top of Ethereum",
    what: "Base is a Layer 2: a second network that does the work cheaply and then saves its results on Ethereum for safety. You write the same code as on Ethereum.",
    language: "Solidity, the same language as Ethereum.",
    analogy: "An express checkout that still reports to the main till.",
    goodFor: "Everyday apps where fees must stay tiny.",
    color: "#0052ff",
  },
  arbitrum: {
    tagline: "A Layer 2 for Ethereum",
    what: "Arbitrum bundles many transactions together and settles them on Ethereum. That makes them cheaper while keeping Ethereum's security.",
    language: "Solidity. It can also run Rust programs through a feature called Stylus.",
    analogy: "A carpool: many riders share one trip and split the cost.",
    goodFor: "Trading and lending apps that need low fees.",
    color: "#28a0f0",
  },
  tron: {
    tagline: "Built for moving digital dollars",
    what: "TRON is an Ethereum-like chain used mostly to send stablecoins, which are tokens that follow the price of the dollar. It has its own fee system.",
    language: "Solidity, with a few small differences from Ethereum.",
    analogy: "A money transfer counter that never closes.",
    goodFor: "Payments and stablecoin transfers.",
    color: "#eb0029",
  },
  solana: {
    tagline: "Very fast, built for volume",
    what: "Solana handles thousands of transactions a second for a tiny fee. Programs and the data they use are kept apart, which is different from Ethereum.",
    language: "Rust, usually with a helper toolkit called Anchor.",
    analogy: "A kitchen with many cooks working at once, each on their own dish.",
    goodFor: "Trading, payments and consumer apps that need speed.",
    color: "#9945ff",
  },
  stellar: {
    tagline: "Payments first, contracts second",
    what: "Stellar was made to move money across borders quickly and cheaply. Its newer contract system, Soroban, lets you add your own programs.",
    language: "Rust, with the Soroban toolkit.",
    analogy: "A bank transfer that arrives in seconds instead of days.",
    goodFor: "Payments, remittances and tokenised money.",
    color: "#8a8f98",
  },
  sui: {
    tagline: "Everything is an object you own",
    what: "On Sui, each coin or item is its own object with an owner. Things that do not touch each other can be processed at the same time, so it stays fast.",
    language: "Move, a language designed so that assets cannot be copied or lost by mistake.",
    analogy: "Physical items in your pocket rather than numbers in a ledger.",
    goodFor: "Games and apps with many digital items.",
    color: "#4da2ff",
  },
  aptos: {
    tagline: "Safety-first chain using Move",
    what: "Aptos stores your assets inside your own account and uses the Move language to stop common money bugs before the code ever runs.",
    language: "Move, a language where assets behave like real objects.",
    analogy: "Keeping valuables in your own locker instead of a shared warehouse.",
    goodFor: "Financial apps where mistakes must be impossible.",
    color: "#06b6a4",
  },
  starknet: {
    tagline: "Proves its work with maths",
    what: "Starknet runs programs off Ethereum and then posts a short mathematical proof that everything was done correctly. Ethereum only has to check the proof.",
    language: "Cairo, a Rust-like language made for these proofs.",
    analogy: "Handing in a stamped receipt instead of asking everyone to redo your sums.",
    goodFor: "Heavy computation that would be too costly on Ethereum.",
    color: "#ec796b",
  },
  cardano: {
    tagline: "Research-led and predictable",
    what: "Cardano keeps money in separate boxes instead of account balances. A small script on each box decides whether a transaction may open it.",
    language: "Aiken, a small modern language. Older contracts use Plutus.",
    analogy: "Cash envelopes, each with its own lock and written conditions.",
    goodFor: "Apps where you must know the exact result before sending.",
    color: "#2a6df4",
  },
  near: {
    tagline: "Readable names and familiar languages",
    what: "NEAR uses account names like alice.near instead of long codes, and lets you write contracts in languages web developers already know.",
    language: "TypeScript or JavaScript. Rust if you want more control.",
    analogy: "An email address instead of a long serial number.",
    goodFor: "Web developers taking their first step into Web3.",
    color: "#00c08b",
  },
  cosmos: {
    tagline: "Many chains that talk to each other",
    what: "Cosmos is a family of independent blockchains that can send messages and tokens to one another through a shared standard called IBC.",
    language: "Rust, with the CosmWasm toolkit.",
    analogy: "Separate countries with an agreed postal system between them.",
    goodFor: "Teams that want their own chain for one app.",
    color: "#6f7390",
  },
  algorand: {
    tagline: "Instant finality, Python contracts",
    what: "On Algorand a transaction is final within seconds and cannot be rolled back. Several transfers can be grouped so they all happen or none do.",
    language: "Python, compiled for the Algorand virtual machine.",
    analogy: "A swap where both sides hand over at the same moment.",
    goodFor: "Payments and assets that need a sure, quick result.",
    color: "#7a8591",
  },
  tezos: {
    tagline: "A chain that upgrades itself by vote",
    what: "Tezos changes its own rules through votes by its users, without splitting into two chains. Its contracts are designed to be checked with formal maths.",
    language: "LIGO or SmartPy, which turn into a low-level language called Michelson.",
    analogy: "A club whose members vote on rule changes, then all follow the new rules.",
    goodFor: "Art, collectibles and high-assurance contracts.",
    color: "#2c7df7",
  },
};

/** The Academy course that teaches a chain from zero. */
export function academyCourseHref(ecosystemId: string): string | null {
  if (!(ecosystemId in CHAIN_GUIDES)) return null;
  return `/academy/complete-${ecosystemId === "ethereum-evm" ? "ethereum" : ecosystemId}`;
}

/** Whether a learner can write and run code for this chain on the site today. */
export function chainStatus(challengeCount: number): {
  live: boolean;
  label: string;
  detail: string;
} {
  return challengeCount > 0
    ? {
        live: true,
        label: "Code it here now",
        detail: `Yes. ${challengeCount} ${challengeCount === 1 ? "challenge is" : "challenges are"} ready: you write the code in the browser and we test it.`,
      }
    : {
        live: false,
        label: "Lessons only for now",
        detail: "Not yet. You can read the lessons and the notes today. Coding challenges for it are on the way.",
      };
}
