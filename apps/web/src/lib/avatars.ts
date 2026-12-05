export type AvatarCategory = "human" | "robot" | "web3" | "developer" | "security" | "aesthetic";

export type AvatarMotif =
  | "human"
  | "robot"
  | "eth-diamond"
  | "sol-velocity"
  | "near-bos"
  | "arb-orbit"
  | "base-beacon"
  | "poly-zk"
  | "bnb-forge"
  | "monad-parallel"
  | "stark-proof"
  | "btc-genesis"
  | "dev-shell"
  | "dev-solc"
  | "dev-rust"
  | "dev-bytecode"
  | "dev-git"
  | "dev-compiler"
  | "dev-rpc"
  | "dev-stack"
  | "sec-sentinel"
  | "sec-firewall"
  | "sec-mev"
  | "sec-vault"
  | "zk-snark"
  | "zk-merkle"
  | "mesh-eclipse"
  | "mesh-cybergrid"
  | "mesh-liquid"
  | "mesh-prism";

/** Appearance of a People or Robot avatar. Fields not relevant to the motif are ignored. */
export interface AvatarLook {
  skin?: string;
  hair?: string;
  hairStyle?: "short" | "long" | "bun" | "curly" | "afro" | "mohawk" | "cap" | "hood" | "scarf" | "bald";
  extras?: Array<"beard" | "glasses" | "shades" | "headphones">;
  head?: "square" | "round" | "dome" | "hex";
  eyes?: "leds" | "visor" | "cyclops" | "squares" | "happy";
  mouth?: "grill" | "smile" | "line" | "none";
  antenna?: "single" | "double" | "dish" | "none";
  metal?: string;
}

export interface AvatarPreset {
  id: string;
  label: string;
  vibe: string;
  category: AvatarCategory;
  bg: [string, string];
  accent: string;
  secondary: string;
  motif: AvatarMotif;
  look?: AvatarLook;
}

export const AVATAR_CATEGORY_LABELS: Array<{ id: "all" | AvatarCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "human", label: "People" },
  { id: "robot", label: "Robots & AI" },
  { id: "web3", label: "Web3 Chains" },
  { id: "developer", label: "Developer & Code" },
  { id: "security", label: "Security & ZK" },
  { id: "aesthetic", label: "Dark Shaders" },
];

export const AVATAR_PRESETS: AvatarPreset[] = [
  // People
  {
    id: "preset:dev-nova",
    label: "Nova",
    vibe: "Frontend builder",
    category: "human",
    bg: ["#0b1020", "#1e1b4b"],
    accent: "#6366f1",
    secondary: "#22d3ee",
    motif: "human",
    look: { skin: "#f1c8a5", hair: "#2b1b12", hairStyle: "short", extras: ["glasses"] },
  },
  {
    id: "preset:dev-kai",
    label: "Kai",
    vibe: "Hoodie hacker",
    category: "human",
    bg: ["#06110f", "#0f2a26"],
    accent: "#10b981",
    secondary: "#34d399",
    motif: "human",
    look: { skin: "#d9a074", hair: "#1a1410", hairStyle: "hood", extras: [] },
  },
  {
    id: "preset:dev-zara",
    label: "Zara",
    vibe: "Protocol engineer",
    category: "human",
    bg: ["#170a22", "#3b0f4d"],
    accent: "#c026d3",
    secondary: "#f0abfc",
    motif: "human",
    look: { skin: "#8d5a3b", hair: "#120c0a", hairStyle: "long", extras: [] },
  },
  {
    id: "preset:dev-arjun",
    label: "Arjun",
    vibe: "Solidity auditor",
    category: "human",
    bg: ["#0a1424", "#12305a"],
    accent: "#2563eb",
    secondary: "#93c5fd",
    motif: "human",
    look: { skin: "#b9794f", hair: "#0f0b09", hairStyle: "short", extras: ["beard"] },
  },
  {
    id: "preset:dev-mei",
    label: "Mei",
    vibe: "ZK researcher",
    category: "human",
    bg: ["#1a0a12", "#4a1030"],
    accent: "#e11d48",
    secondary: "#fda4af",
    motif: "human",
    look: { skin: "#f3d3b4", hair: "#15100e", hairStyle: "bun", extras: ["glasses"] },
  },
  {
    id: "preset:dev-omar",
    label: "Omar",
    vibe: "Node operator",
    category: "human",
    bg: ["#0f1408", "#27330f"],
    accent: "#84cc16",
    secondary: "#d9f99d",
    motif: "human",
    look: { skin: "#a36a44", hair: "#100c0a", hairStyle: "curly", extras: ["beard"] },
  },
  {
    id: "preset:dev-aisha",
    label: "Aisha",
    vibe: "Smart-contract dev",
    category: "human",
    bg: ["#07151a", "#0e3a44"],
    accent: "#0891b2",
    secondary: "#67e8f9",
    motif: "human",
    look: { skin: "#c98d63", hair: "#1a120e", hairStyle: "scarf", extras: [] },
  },
  {
    id: "preset:dev-leo",
    label: "Leo",
    vibe: "MEV searcher",
    category: "human",
    bg: ["#160d05", "#3a2408"],
    accent: "#f59e0b",
    secondary: "#fde68a",
    motif: "human",
    look: { skin: "#e9bf99", hair: "#6b3f1d", hairStyle: "cap", extras: ["shades"] },
  },
  {
    id: "preset:dev-ivy",
    label: "Ivy",
    vibe: "Design engineer",
    category: "human",
    bg: ["#0d0b1f", "#2a1f5c"],
    accent: "#8b5cf6",
    secondary: "#f472b6",
    motif: "human",
    look: { skin: "#f6d7bd", hair: "#b4532a", hairStyle: "long", extras: ["headphones"] },
  },
  {
    id: "preset:dev-tunde",
    label: "Tunde",
    vibe: "Rust systems dev",
    category: "human",
    bg: ["#140a06", "#3d1a0c"],
    accent: "#ea580c",
    secondary: "#fdba74",
    motif: "human",
    look: { skin: "#6f4329", hair: "#0c0908", hairStyle: "afro", extras: [] },
  },
  {
    id: "preset:dev-rio",
    label: "Rio",
    vibe: "Punk cryptographer",
    category: "human",
    bg: ["#060d14", "#0f2536"],
    accent: "#0ea5e9",
    secondary: "#f43f5e",
    motif: "human",
    look: { skin: "#dfa87f", hair: "#1c1410", hairStyle: "mohawk", extras: ["shades"] },
  },
  {
    id: "preset:dev-sam",
    label: "Sam",
    vibe: "Calm architect",
    category: "human",
    bg: ["#0c0c0f", "#1f2230"],
    accent: "#64748b",
    secondary: "#e2e8f0",
    motif: "human",
    look: { skin: "#eecdb0", hair: "#2a1c14", hairStyle: "bald", extras: ["beard", "glasses"] },
  },
  // Robots & AI
  {
    id: "preset:bot-pixel",
    label: "Pixel",
    vibe: "Friendly helper bot",
    category: "robot",
    bg: ["#07101d", "#12284a"],
    accent: "#38bdf8",
    secondary: "#f8fafc",
    motif: "robot",
    look: { metal: "#cbd5e1", head: "square", eyes: "leds", mouth: "smile", antenna: "single" },
  },
  {
    id: "preset:bot-sentry",
    label: "Sentry",
    vibe: "Audit sentinel",
    category: "robot",
    bg: ["#140707", "#3b0d0d"],
    accent: "#ef4444",
    secondary: "#fca5a5",
    motif: "robot",
    look: { metal: "#94a3b8", head: "dome", eyes: "visor", mouth: "line", antenna: "none" },
  },
  {
    id: "preset:bot-oracle",
    label: "Oracle",
    vibe: "All-seeing feed",
    category: "robot",
    bg: ["#0d0a1f", "#281b5c"],
    accent: "#a78bfa",
    secondary: "#22d3ee",
    motif: "robot",
    look: { metal: "#c4b5fd", head: "round", eyes: "cyclops", mouth: "none", antenna: "dish" },
  },
  {
    id: "preset:bot-forge",
    label: "Forge",
    vibe: "Build pipeline unit",
    category: "robot",
    bg: ["#161003", "#3a2a06"],
    accent: "#f59e0b",
    secondary: "#fde68a",
    motif: "robot",
    look: { metal: "#d6d3d1", head: "hex", eyes: "squares", mouth: "grill", antenna: "double" },
  },
  {
    id: "preset:bot-neon",
    label: "Neon",
    vibe: "Arcade android",
    category: "robot",
    bg: ["#0b0518", "#2a0a4a"],
    accent: "#e879f9",
    secondary: "#22d3ee",
    motif: "robot",
    look: { metal: "#a5b4fc", head: "square", eyes: "happy", mouth: "smile", antenna: "double" },
  },
  {
    id: "preset:bot-atlas",
    label: "Atlas",
    vibe: "Validator core",
    category: "robot",
    bg: ["#04130d", "#0a3323"],
    accent: "#10b981",
    secondary: "#a7f3d0",
    motif: "robot",
    look: { metal: "#9ca3af", head: "dome", eyes: "leds", mouth: "grill", antenna: "single" },
  },
  {
    id: "preset:bot-echo",
    label: "Echo",
    vibe: "Relay drone",
    category: "robot",
    bg: ["#06121a", "#0b3142"],
    accent: "#06b6d4",
    secondary: "#f0f9ff",
    motif: "robot",
    look: { metal: "#e2e8f0", head: "round", eyes: "visor", mouth: "smile", antenna: "dish" },
  },
  {
    id: "preset:bot-volt",
    label: "Volt",
    vibe: "Overclocked agent",
    category: "robot",
    bg: ["#151504", "#3a3a07"],
    accent: "#eab308",
    secondary: "#fef9c3",
    motif: "robot",
    look: { metal: "#a8a29e", head: "hex", eyes: "cyclops", mouth: "line", antenna: "single" },
  },
  {
    id: "preset:bot-ghost",
    label: "Ghost",
    vibe: "Stealth indexer",
    category: "robot",
    bg: ["#0b0c10", "#1c1f2b"],
    accent: "#94a3b8",
    secondary: "#e2e8f0",
    motif: "robot",
    look: { metal: "#475569", head: "dome", eyes: "squares", mouth: "none", antenna: "none" },
  },
  {
    id: "preset:bot-rose",
    label: "Rose",
    vibe: "Gentle companion",
    category: "robot",
    bg: ["#1a0812", "#47102c"],
    accent: "#fb7185",
    secondary: "#fecdd3",
    motif: "robot",
    look: { metal: "#fbcfe8", head: "round", eyes: "happy", mouth: "smile", antenna: "single" },
  },
  // Web3 Chains & Protocols
  {
    id: "preset:eth-diamond",
    label: "ETH Crystal",
    vibe: "Ethereum L1",
    category: "web3",
    bg: ["#090a1a", "#1e1b4b"],
    accent: "#627eea",
    secondary: "#38bdf8",
    motif: "eth-diamond",
  },
  {
    id: "preset:sol-velocity",
    label: "SOL Velocity",
    vibe: "Solana SVM",
    category: "web3",
    bg: ["#070b14", "#1b0b2e"],
    accent: "#14f195",
    secondary: "#9945ff",
    motif: "sol-velocity",
  },
  {
    id: "preset:near-bos",
    label: "NEAR Core",
    vibe: "NEAR Sharded",
    category: "web3",
    bg: ["#04120e", "#062c22"],
    accent: "#00ec97",
    secondary: "#22d3ee",
    motif: "near-bos",
  },
  {
    id: "preset:arb-orbit",
    label: "Arbitrum Orbit",
    vibe: "Nitro Rollup",
    category: "web3",
    bg: ["#081426", "#162844"],
    accent: "#28a0f0",
    secondary: "#96bedc",
    motif: "arb-orbit",
  },
  {
    id: "preset:base-beacon",
    label: "Base Beacon",
    vibe: "Onchain L2",
    category: "web3",
    bg: ["#030b26", "#071a52"],
    accent: "#3b82f6",
    secondary: "#e0f2fe",
    motif: "base-beacon",
  },
  {
    id: "preset:poly-zk",
    label: "Polygon zkEVM",
    vibe: "AggLayer Proof",
    category: "web3",
    bg: ["#130926", "#2c1154"],
    accent: "#a855f7",
    secondary: "#e879f9",
    motif: "poly-zk",
  },
  {
    id: "preset:bnb-forge",
    label: "BNB Ledger",
    vibe: "BNB Smart Chain",
    category: "web3",
    bg: ["#161004", "#2d1f05"],
    accent: "#f0b90b",
    secondary: "#fde047",
    motif: "bnb-forge",
  },
  {
    id: "preset:monad-parallel",
    label: "Monad Parallel",
    vibe: "10k TPS EVM",
    category: "web3",
    bg: ["#120926", "#23124d"],
    accent: "#836ef9",
    secondary: "#c4b5fd",
    motif: "monad-parallel",
  },
  {
    id: "preset:stark-proof",
    label: "Starknet STARK",
    vibe: "Cairo Validity",
    category: "web3",
    bg: ["#0c0c24", "#241226"],
    accent: "#ec796b",
    secondary: "#60a5fa",
    motif: "stark-proof",
  },
  {
    id: "preset:btc-genesis",
    label: "Block Zero",
    vibe: "Genesis Hash",
    category: "web3",
    bg: ["#140c05", "#291706"],
    accent: "#f7931a",
    secondary: "#fbbf24",
    motif: "btc-genesis",
  },

  // Developer & Terminal
  {
    id: "preset:dev-shell",
    label: "Root Shell >_",
    vibe: "CLI Engineer",
    category: "developer",
    bg: ["#09090b", "#18181b"],
    accent: "#22d3ee",
    secondary: "#34d399",
    motif: "dev-shell",
  },
  {
    id: "preset:dev-solc",
    label: "Solidity {AST}",
    vibe: "Smart Contracts",
    category: "developer",
    bg: ["#0b0f19", "#172033"],
    accent: "#38bdf8",
    secondary: "#facc15",
    motif: "dev-solc",
  },
  {
    id: "preset:dev-rust",
    label: "Rust Alloy",
    vibe: "Systems Runtime",
    category: "developer",
    bg: ["#140b09", "#241410"],
    accent: "#fb923c",
    secondary: "#f87171",
    motif: "dev-rust",
  },
  {
    id: "preset:dev-bytecode",
    label: "EVM Bytecode",
    vibe: "0x6080 Opcodes",
    category: "developer",
    bg: ["#05120a", "#0b2415"],
    accent: "#4ade80",
    secondary: "#2dd4bf",
    motif: "dev-bytecode",
  },
  {
    id: "preset:dev-git",
    label: "Mainnet DAG",
    vibe: "Ship & Merge",
    category: "developer",
    bg: ["#090d16", "#161f33"],
    accent: "#a78bfa",
    secondary: "#22d3ee",
    motif: "dev-git",
  },
  {
    id: "preset:dev-compiler",
    label: "LLVM Pipeline",
    vibe: "Compiler Architect",
    category: "developer",
    bg: ["#0c0c12", "#1f2233"],
    accent: "#818cf8",
    secondary: "#38bdf8",
    motif: "dev-compiler",
  },
  {
    id: "preset:dev-rpc",
    label: "RPC Telemetry",
    vibe: "Node Infra",
    category: "developer",
    bg: ["#06111c", "#0e2236"],
    accent: "#2dd4bf",
    secondary: "#3b82f6",
    motif: "dev-rpc",
  },
  {
    id: "preset:dev-stack",
    label: "Protocol Stack",
    vibe: "Isometric Core",
    category: "developer",
    bg: ["#09090b", "#1e1b4b"],
    accent: "#c084fc",
    secondary: "#38bdf8",
    motif: "dev-stack",
  },

  // Security & ZK
  {
    id: "preset:sec-sentinel",
    label: "Audit Sentinel",
    vibe: "Whitehat Shield",
    category: "security",
    bg: ["#0c0a14", "#231026"],
    accent: "#f43f5e",
    secondary: "#22d3ee",
    motif: "sec-sentinel",
  },
  {
    id: "preset:sec-firewall",
    label: "Invariant Guard",
    vibe: "Reentrancy Lock",
    category: "security",
    bg: ["#18070b", "#2d0b14"],
    accent: "#fb7185",
    secondary: "#fbbf24",
    motif: "sec-firewall",
  },
  {
    id: "preset:sec-mev",
    label: "Dark Forest Radar",
    vibe: "MEV & Mempool",
    category: "security",
    bg: ["#031214", "#082429"],
    accent: "#34d399",
    secondary: "#a3e635",
    motif: "sec-mev",
  },
  {
    id: "preset:sec-vault",
    label: "Multisig Core",
    vibe: "Threshold Custody",
    category: "security",
    bg: ["#0f111a", "#1c2236"],
    accent: "#fbbf24",
    secondary: "#38bdf8",
    motif: "sec-vault",
  },
  {
    id: "preset:zk-snark",
    label: "zk-SNARK Gate",
    vibe: "R1CS Verifier",
    category: "security",
    bg: ["#050d1a", "#1a1038"],
    accent: "#22d3ee",
    secondary: "#f472b6",
    motif: "zk-snark",
  },
  {
    id: "preset:zk-merkle",
    label: "Merkle Root",
    vibe: "Cryptographic Tree",
    category: "security",
    bg: ["#041a15", "#0c2b26"],
    accent: "#2dd4bf",
    secondary: "#a3e635",
    motif: "zk-merkle",
  },

  // Sleek Dark Shaders / Aesthetic Minimal
  {
    id: "preset:mesh-eclipse",
    label: "Eclipse Ring",
    vibe: "Liquid Titanium",
    category: "aesthetic",
    bg: ["#050507", "#18181f"],
    accent: "#e4e4e7",
    secondary: "#38bdf8",
    motif: "mesh-eclipse",
  },
  {
    id: "preset:mesh-cybergrid",
    label: "Horizon Vector",
    vibe: "Perspective Mesh",
    category: "aesthetic",
    bg: ["#0e071c", "#210b36"],
    accent: "#f472b6",
    secondary: "#22d3ee",
    motif: "mesh-cybergrid",
  },
  {
    id: "preset:mesh-liquid",
    label: "Obsidian Ripple",
    vibe: "Dark Wave Shader",
    category: "aesthetic",
    bg: ["#07090f", "#111827"],
    accent: "#60a5fa",
    secondary: "#a78bfa",
    motif: "mesh-liquid",
  },
  {
    id: "preset:mesh-prism",
    label: "Monolith Prism",
    vibe: "Edge Refraction",
    category: "aesthetic",
    bg: ["#09090b", "#171724"],
    accent: "#22d3ee",
    secondary: "#e879f9",
    motif: "mesh-prism",
  },
];

// Preserve compatibility with any previously saved preset IDs
const LEGACY_PRESET_ALIASES: Record<string, string> = {
  "preset:cyber-prism": "preset:eth-diamond",
  "preset:aurora-orb": "preset:near-bos",
  "preset:obsidian-visor": "preset:sec-sentinel",
  "preset:neon-fox": "preset:dev-solc",
  "preset:sol-helix": "preset:sol-velocity",
  "preset:holo-lotus": "preset:poly-zk",
  "preset:monolith-hex": "preset:mesh-prism",
  "preset:crimson-core": "preset:sec-firewall",
  "preset:quantum-node": "preset:arb-orbit",
  "preset:ember-wolf": "preset:btc-genesis",
  "preset:zenith-halo": "preset:mesh-eclipse",
  "preset:zk-lattice": "preset:zk-snark",
};

export const AVATAR_PRESET_MAP = new Map(AVATAR_PRESETS.map((p) => [p.id, p]));

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_CUSTOM_PHOTO_LENGTH = 160_000;

/**
 * Validates any client-supplied avatar value:
 * - empty string (reset to deterministic monogram)
 * - built-in preset ID (`preset:...`)
 * - HTTPS URL (strictly https://, <= 500 chars)
 * - compressed raster data URL (png/jpeg/webp only, <= 160 KB, never SVG)
 */
export function isValidAvatarValue(value: string): boolean {
  if (value === "") return true;
  if (AVATAR_PRESET_MAP.has(value) || value in LEGACY_PRESET_ALIASES) return true;
  if (value.startsWith("https://") && value.length <= 500) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  if (value.startsWith("data:image/")) {
    return value.length <= MAX_CUSTOM_PHOTO_LENGTH && SAFE_DATA_IMAGE_RE.test(value);
  }
  return false;
}

export function getAvatarPreset(value?: string | null): AvatarPreset | undefined {
  if (!value) return undefined;
  const canonical = LEGACY_PRESET_ALIASES[value] ?? value;
  return AVATAR_PRESET_MAP.get(canonical);
}
