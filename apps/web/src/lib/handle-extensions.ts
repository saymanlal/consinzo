export interface HandleExtensionOption {
  ext: string;
  label: string;
  ecosystem: string;
  badgeColor: string;
}

export const HANDLE_EXTENSIONS: HandleExtensionOption[] = [
  { ext: "", label: "None", ecosystem: "Standard handle", badgeColor: "border-zinc-500/30 text-zinc-400" },
  { ext: ".eth", label: ".eth", ecosystem: "Ethereum", badgeColor: "border-indigo-400/45 bg-indigo-500/15 text-indigo-200" },
  { ext: ".sol", label: ".sol", ecosystem: "Solana", badgeColor: "border-emerald-400/45 bg-emerald-500/15 text-emerald-200" },
  { ext: ".near", label: ".near", ecosystem: "NEAR Protocol", badgeColor: "border-teal-400/45 bg-teal-500/15 text-teal-200" },
  { ext: ".bnb", label: ".bnb", ecosystem: "BNB Chain", badgeColor: "border-amber-400/45 bg-amber-500/15 text-amber-200" },
  { ext: ".arb", label: ".arb", ecosystem: "Arbitrum", badgeColor: "border-sky-400/45 bg-sky-500/15 text-sky-200" },
  { ext: ".poly", label: ".poly", ecosystem: "Polygon", badgeColor: "border-purple-400/45 bg-purple-500/15 text-purple-200" },
  { ext: ".base", label: ".base", ecosystem: "Base", badgeColor: "border-blue-400/45 bg-blue-500/15 text-blue-200" },
  { ext: ".mon", label: ".mon", ecosystem: "Monad", badgeColor: "border-violet-400/45 bg-violet-500/15 text-violet-200" },
  { ext: ".rbh", label: ".rbh", ecosystem: "Robinhood Chain", badgeColor: "border-lime-400/45 bg-lime-500/15 text-lime-200" },
  { ext: ".op", label: ".op", ecosystem: "Optimism", badgeColor: "border-rose-400/45 bg-rose-500/15 text-rose-200" },
  { ext: ".zk", label: ".zk", ecosystem: "Zero-Knowledge", badgeColor: "border-cyan-400/45 bg-cyan-500/15 text-cyan-200" },
  { ext: ".sui", label: ".sui", ecosystem: "Sui Move", badgeColor: "border-cyan-300/45 bg-cyan-400/15 text-cyan-100" },
  { ext: ".apt", label: ".apt", ecosystem: "Aptos Move", badgeColor: "border-zinc-300/45 bg-zinc-400/15 text-zinc-100" },
  { ext: ".dev", label: ".dev", ecosystem: "Protocol Engineer", badgeColor: "border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200" },
  { ext: ".sec", label: ".sec", ecosystem: "Security Auditor", badgeColor: "border-red-400/45 bg-red-500/15 text-red-200" },
];

const VALID_EXTENSION_SET = new Set(HANDLE_EXTENSIONS.map((h) => h.ext));

export function isValidHandleExtension(value: string): boolean {
  return VALID_EXTENSION_SET.has(value);
}

export function getHandleExtensionMeta(ext?: string | null): HandleExtensionOption | undefined {
  if (!ext) return undefined;
  return HANDLE_EXTENSIONS.find((h) => h.ext === ext);
}

export function formatDeveloperHandle(username: string, handleExtension?: string | null): string {
  const ext = handleExtension && VALID_EXTENSION_SET.has(handleExtension) ? handleExtension : "";
  return `@${username}${ext}`;
}
