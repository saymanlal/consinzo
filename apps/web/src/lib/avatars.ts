export type AvatarCategory = "web3" | "developer" | "security" | "aesthetic";

export type AvatarMotif =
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

export interface AvatarPreset {
  id: string;
  label: string;
  vibe: string;
  category: AvatarCategory;
  bg: [string, string];
  accent: string;
  secondary: string;
  motif: AvatarMotif;
}

export const AVATAR_CATEGORY_LABELS: Array<{ id: "all" | AvatarCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "web3", label: "Web3 Chains" },
  { id: "developer", label: "Developer & Code" },
  { id: "security", label: "Security & ZK" },
  { id: "aesthetic", label: "Dark Shaders" },
];

export const AVATAR_PRESETS: AvatarPreset[] = [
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
