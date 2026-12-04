export interface AvatarPreset {
  id: string;
  label: string;
  vibe: string;
  bg: [string, string];
  accent: string;
  secondary: string;
  motif:
    | "cyber-prism"
    | "aurora-orb"
    | "obsidian-visor"
    | "neon-fox"
    | "sol-helix"
    | "holo-lotus"
    | "monolith-hex"
    | "crimson-core"
    | "quantum-node"
    | "ember-wolf"
    | "zenith-halo"
    | "zk-lattice";
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "preset:cyber-prism",
    label: "Cyber Prism",
    vibe: "Faceted Hologram",
    bg: ["#0f172a", "#1e1b4b"],
    accent: "#22d3ee",
    secondary: "#a855f7",
    motif: "cyber-prism",
  },
  {
    id: "preset:aurora-orb",
    label: "Aurora Orb",
    vibe: "Northern Plasma",
    bg: ["#042f2e", "#0f172a"],
    accent: "#34d399",
    secondary: "#38bdf8",
    motif: "aurora-orb",
  },
  {
    id: "preset:obsidian-visor",
    label: "Obsidian Visor",
    vibe: "Cybernetics",
    bg: ["#09090b", "#18181b"],
    accent: "#f43f5e",
    secondary: "#fb923c",
    motif: "obsidian-visor",
  },
  {
    id: "preset:neon-fox",
    label: "Kitsune Mesh",
    vibe: "Low-Poly Fox",
    bg: ["#1c1917", "#31102f"],
    accent: "#fb923c",
    secondary: "#e879f9",
    motif: "neon-fox",
  },
  {
    id: "preset:sol-helix",
    label: "Sol Helix",
    vibe: "Golden Ratio",
    bg: ["#1e1b4b", "#451a03"],
    accent: "#facc15",
    secondary: "#f97316",
    motif: "sol-helix",
  },
  {
    id: "preset:holo-lotus",
    label: "Holo Lotus",
    vibe: "Iridescent Zen",
    bg: ["#2e1065", "#0c4a6e"],
    accent: "#f472b6",
    secondary: "#22d3ee",
    motif: "holo-lotus",
  },
  {
    id: "preset:monolith-hex",
    label: "Monolith Hex",
    vibe: "Protocol Cube",
    bg: ["#09090b", "#172554"],
    accent: "#60a5fa",
    secondary: "#818cf8",
    motif: "monolith-hex",
  },
  {
    id: "preset:crimson-core",
    label: "Crimson Reactor",
    vibe: "Zero-Day Edge",
    bg: ["#1a060b", "#2e0219"],
    accent: "#fb7185",
    secondary: "#f59e0b",
    motif: "crimson-core",
  },
  {
    id: "preset:quantum-node",
    label: "Quantum Node",
    vibe: "Orbital Mesh",
    bg: ["#020617", "#134e4a"],
    accent: "#2dd4bf",
    secondary: "#a78bfa",
    motif: "quantum-node",
  },
  {
    id: "preset:ember-wolf",
    label: "Ember Wolf",
    vibe: "Solar Guardian",
    bg: ["#18181b", "#431407"],
    accent: "#fde047",
    secondary: "#ef4444",
    motif: "ember-wolf",
  },
  {
    id: "preset:zenith-halo",
    label: "Zenith Halo",
    vibe: "Eclipse Crown",
    bg: ["#0a0a0f", "#3b0764"],
    accent: "#e879f9",
    secondary: "#fde047",
    motif: "zenith-halo",
  },
  {
    id: "preset:zk-lattice",
    label: "ZK Lattice",
    vibe: "Proof Matrix",
    bg: ["#022c22", "#1e293b"],
    accent: "#a3e635",
    secondary: "#22d3ee",
    motif: "zk-lattice",
  },
];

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
  if (AVATAR_PRESET_MAP.has(value)) return true;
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
  return AVATAR_PRESET_MAP.get(value);
}
