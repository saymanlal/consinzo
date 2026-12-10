import type { AchievementIcon, AchievementMeta } from "./achievements";
import { DIRECTOR_SIGNATURE_DARK_DATA_URI, DIRECTOR_SIGNATURE_LIGHT_DATA_URI } from "./director-signature";
import { ECOSYSTEM_SVG_DATA_URI } from "./ecosystem-svg-data";

export interface CertificateTheme {
  id: string;
  trackLabel: string;
  surfaceMode: "light" | "dark";
  outerBg: string;
  cardBg: string;
  cardGradient: string;
  borderColor: string;
  innerBorderColor: string;
  accentColor: string;
  secondaryAccent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
  logoDataUri: string;
  signatureDataUri: string;
  badgeCode: string;
  badgeIcon: AchievementIcon;
  badgeColors: [string, string];
  badgeFoil: string;
}

function makeInlineSvgDataUri(svg: string): string {
  const b64 = Buffer.from(svg.trim(), "utf8").toString("base64");
  return `data:image/svg+xml;base64,${b64}`;
}

const SOLIDITY_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#0F172A"/>
  <path d="M24 6L34 19L24 25L14 19L24 6Z" fill="#38BDF8" fill-opacity="0.9"/>
  <path d="M24 42L14 29L24 23L34 29L24 42Z" fill="#818CF8" fill-opacity="0.9"/>
  <path d="M24 6L34 19L24 25V6Z" fill="#BAE6FD" fill-opacity="0.7"/>
  <path d="M24 42L34 29L24 23V42Z" fill="#C7D2FE" fill-opacity="0.7"/>
</svg>`);

const SECURITY_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#2A0912"/>
  <path d="M24 7L38 13V23C38 31.8 32 38.6 24 41C16 38.6 10 31.8 10 23V13L24 7Z" stroke="#FB7185" stroke-width="2.5" fill="#F43F5E" fill-opacity="0.18"/>
  <path d="M18.5 24.5L22.5 28.5L30.5 19.5" stroke="#FDA4AF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);

const DEFI_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#06221C"/>
  <circle cx="24" cy="24" r="13" stroke="#34D399" stroke-width="2.5" fill="#10B981" fill-opacity="0.16"/>
  <path d="M18 28L23 21L27 25L32 17" stroke="#A7F3D0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);

const VYPER_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#1E1035"/>
  <path d="M13 13L24 37L35 13H29L24 25L19 13H13Z" fill="#C084FC"/>
  <circle cx="24" cy="14" r="3" fill="#34D399"/>
</svg>`);

const RUST_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#231208"/>
  <circle cx="24" cy="24" r="12" stroke="#FB923C" stroke-width="3" stroke-dasharray="5 3"/>
  <path d="M18 30V18H26C28.8 18 30.5 19.6 30.5 22C30.5 24 29 25.5 27 25.8L31 30H26.5L23 26H21.5V30H18Z" fill="#FDE047"/>
</svg>`);

const ZERO_SVG = makeInlineSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="10" fill="#0C4A6E"/>
  <rect x="13" y="13" width="22" height="22" rx="5" stroke="#7DD3FC" stroke-width="2.5"/>
  <path d="M19 24H29M24 19V29" stroke="#E0F2FE" stroke-width="2.5" stroke-linecap="round"/>
</svg>`);

function buildLightTheme(opts: {
  id: string;
  trackLabel: string;
  outerBg: string;
  cardBg: string;
  cardGradient: string;
  borderColor: string;
  innerBorderColor: string;
  accentColor: string;
  secondaryAccent: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
  logoDataUri: string;
  badgeCode: string;
  badgeIcon: AchievementIcon;
  badgeColors: [string, string];
  badgeFoil: string;
}): CertificateTheme {
  return {
    ...opts,
    surfaceMode: "light",
    textPrimary: "#09090B",
    textSecondary: "#3F3F46",
    textMuted: "#71717A",
    signatureDataUri: DIRECTOR_SIGNATURE_DARK_DATA_URI,
  };
}

function buildDarkTheme(opts: {
  id: string;
  trackLabel: string;
  outerBg: string;
  cardBg: string;
  cardGradient: string;
  borderColor: string;
  innerBorderColor: string;
  accentColor: string;
  secondaryAccent: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
  logoDataUri: string;
  badgeCode: string;
  badgeIcon: AchievementIcon;
  badgeColors: [string, string];
  badgeFoil: string;
}): CertificateTheme {
  return {
    ...opts,
    surfaceMode: "dark",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textMuted: "#94A3B8",
    signatureDataUri: DIRECTOR_SIGNATURE_LIGHT_DATA_URI,
  };
}

const SLUG_TO_THEME: Record<string, CertificateTheme> = {
  "complete-base": buildLightTheme({
    id: "base",
    trackLabel: "BASE ECOSYSTEM",
    outerBg: "#E6EEFF",
    cardBg: "#F8FAFF",
    cardGradient: "linear-gradient(135deg, #FFFFFF 0%, #EFF4FF 55%, #E4ECFF 100%)",
    borderColor: "#0052FF",
    innerBorderColor: "#93C5FD",
    accentColor: "#0052FF",
    secondaryAccent: "#0EA5E9",
    sealBg: "#EFF6FF",
    sealBorder: "#0052FF",
    sealText: "#003EC4",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["base"] ?? ZERO_SVG,
    badgeCode: "CZ-BASE",
    badgeIcon: "layers",
    badgeColors: ["#0052FF", "#38BDF8"],
    badgeFoil: "#DBEAFE",
  }),
  "complete-ethereum": buildDarkTheme({
    id: "ethereum",
    trackLabel: "ETHEREUM EVM",
    outerBg: "#070913",
    cardBg: "#0C1021",
    cardGradient: "linear-gradient(135deg, #0D1124 0%, #141A33 60%, #0A0D1C 100%)",
    borderColor: "#6366F1",
    innerBorderColor: "#312E81",
    accentColor: "#8FFCF3",
    secondaryAccent: "#CABCF8",
    sealBg: "#111834",
    sealBorder: "#8FFCF3",
    sealText: "#8FFCF3",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["ethereum-evm"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-ETH",
    badgeIcon: "gem",
    badgeColors: ["#8FFCF3", "#818CF8"],
    badgeFoil: "#E0E7FF",
  }),
  "complete-arbitrum": buildDarkTheme({
    id: "arbitrum",
    trackLabel: "ARBITRUM ONE",
    outerBg: "#0F1722",
    cardBg: "#162131",
    cardGradient: "linear-gradient(135deg, #162131 0%, #1F2E44 55%, #121B28 100%)",
    borderColor: "#28A0F0",
    innerBorderColor: "#1E4D74",
    accentColor: "#38BDF8",
    secondaryAccent: "#93C5FD",
    sealBg: "#11283F",
    sealBorder: "#28A0F0",
    sealText: "#7DD3FC",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["arbitrum"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-ARB",
    badgeIcon: "zap",
    badgeColors: ["#28A0F0", "#1D4ED8"],
    badgeFoil: "#BAE6FD",
  }),
  "complete-bnb": buildDarkTheme({
    id: "bnb",
    trackLabel: "BNB SMART CHAIN",
    outerBg: "#100E09",
    cardBg: "#16140D",
    cardGradient: "linear-gradient(135deg, #18150C 0%, #221D0E 55%, #110F0A 100%)",
    borderColor: "#F0B90B",
    innerBorderColor: "#715609",
    accentColor: "#FCD34D",
    secondaryAccent: "#F0B90B",
    sealBg: "#261E07",
    sealBorder: "#F0B90B",
    sealText: "#FDE68A",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["bnb"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-BNB",
    badgeIcon: "coins",
    badgeColors: ["#F0B90B", "#F59E0B"],
    badgeFoil: "#FEF08A",
  }),
  "complete-tron": buildDarkTheme({
    id: "tron",
    trackLabel: "TRON TVM",
    outerBg: "#14090A",
    cardBg: "#1A0D0E",
    cardGradient: "linear-gradient(135deg, #1E0F11 0%, #2A1215 55%, #140A0B 100%)",
    borderColor: "#EF4444",
    innerBorderColor: "#7F1D1D",
    accentColor: "#F87171",
    secondaryAccent: "#FCA5A5",
    sealBg: "#2D1114",
    sealBorder: "#EF4444",
    sealText: "#FECACA",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["tron"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-TRX",
    badgeIcon: "flame",
    badgeColors: ["#EF4444", "#B91C1C"],
    badgeFoil: "#FECACA",
  }),
  "complete-solana": buildDarkTheme({
    id: "solana",
    trackLabel: "SOLANA ECOSYSTEM",
    outerBg: "#07090F",
    cardBg: "#0D101B",
    cardGradient: "linear-gradient(135deg, #0E1220 0%, #15142B 55%, #0A1618 100%)",
    borderColor: "#14F195",
    innerBorderColor: "#7C3AED",
    accentColor: "#14F195",
    secondaryAccent: "#9945FF",
    sealBg: "#0C1E1B",
    sealBorder: "#14F195",
    sealText: "#6EE7B7",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["solana"] ?? RUST_SVG,
    badgeCode: "CZ-SOL",
    badgeIcon: "zap",
    badgeColors: ["#14F195", "#9945FF"],
    badgeFoil: "#A7F3D0",
  }),
  "complete-stellar": buildDarkTheme({
    id: "stellar",
    trackLabel: "STELLAR SOROBAN",
    outerBg: "#08090C",
    cardBg: "#0E1016",
    cardGradient: "linear-gradient(135deg, #101218 0%, #171B26 55%, #0B0D12 100%)",
    borderColor: "#E2E8F0",
    innerBorderColor: "#475569",
    accentColor: "#F8FAFC",
    secondaryAccent: "#38BDF8",
    sealBg: "#181C26",
    sealBorder: "#CBD5E1",
    sealText: "#F1F5F9",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["stellar"] ?? RUST_SVG,
    badgeCode: "CZ-XLM",
    badgeIcon: "sparkles",
    badgeColors: ["#E2E8F0", "#38BDF8"],
    badgeFoil: "#FFFFFF",
  }),
  "complete-sui": buildLightTheme({
    id: "sui",
    trackLabel: "SUI MOVE",
    outerBg: "#E6F3FF",
    cardBg: "#F7FBFF",
    cardGradient: "linear-gradient(135deg, #FFFFFF 0%, #EAF5FF 55%, #DFF0FF 100%)",
    borderColor: "#4BA2FF",
    innerBorderColor: "#93C5FD",
    accentColor: "#0284C7",
    secondaryAccent: "#4BA2FF",
    sealBg: "#E0F2FE",
    sealBorder: "#0284C7",
    sealText: "#0369A1",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["sui"] ?? ZERO_SVG,
    badgeCode: "CZ-SUI",
    badgeIcon: "gem",
    badgeColors: ["#4BA2FF", "#0284C7"],
    badgeFoil: "#E0F2FE",
  }),
  "complete-aptos": buildDarkTheme({
    id: "aptos",
    trackLabel: "APTOS MOVE",
    outerBg: "#07080A",
    cardBg: "#0E1014",
    cardGradient: "linear-gradient(135deg, #101318 0%, #181D24 55%, #0B0D11 100%)",
    borderColor: "#2DD4BF",
    innerBorderColor: "#334155",
    accentColor: "#5EEAD4",
    secondaryAccent: "#E2E8F0",
    sealBg: "#0E1F1E",
    sealBorder: "#2DD4BF",
    sealText: "#99F6E4",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["aptos"] ?? ZERO_SVG,
    badgeCode: "CZ-APT",
    badgeIcon: "layers",
    badgeColors: ["#2DD4BF", "#E2E8F0"],
    badgeFoil: "#CCFBF1",
  }),
  "complete-starknet": buildDarkTheme({
    id: "starknet",
    trackLabel: "STARKNET ZK",
    outerBg: "#0F0A1C",
    cardBg: "#150F26",
    cardGradient: "linear-gradient(135deg, #161029 0%, #24163D 55%, #110B1F 100%)",
    borderColor: "#EC796B",
    innerBorderColor: "#6B21A8",
    accentColor: "#F9A8D4",
    secondaryAccent: "#EC796B",
    sealBg: "#26142A",
    sealBorder: "#EC796B",
    sealText: "#FBCFE8",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["starknet"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-STRK",
    badgeIcon: "sparkles",
    badgeColors: ["#EC796B", "#D672EF"],
    badgeFoil: "#FDE68A",
  }),
  "complete-cardano": buildDarkTheme({
    id: "cardano",
    trackLabel: "CARDANO AIKEN",
    outerBg: "#071126",
    cardBg: "#0B1936",
    cardGradient: "linear-gradient(135deg, #0B1936 0%, #122854 55%, #08142C 100%)",
    borderColor: "#3B82F6",
    innerBorderColor: "#1E40AF",
    accentColor: "#93C5FD",
    secondaryAccent: "#60A5FA",
    sealBg: "#102756",
    sealBorder: "#60A5FA",
    sealText: "#DBEAFE",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["cardano"] ?? ZERO_SVG,
    badgeCode: "CZ-ADA",
    badgeIcon: "star",
    badgeColors: ["#246DD3", "#60A5FA"],
    badgeFoil: "#DBEAFE",
  }),
  "complete-near": buildDarkTheme({
    id: "near",
    trackLabel: "NEAR PROTOCOL",
    outerBg: "#070E0B",
    cardBg: "#0B1510",
    cardGradient: "linear-gradient(135deg, #0D1913 0%, #12241B 55%, #09120E 100%)",
    borderColor: "#00EC97",
    innerBorderColor: "#065F46",
    accentColor: "#00EC97",
    secondaryAccent: "#34D399",
    sealBg: "#0A2419",
    sealBorder: "#00EC97",
    sealText: "#6EE7B7",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["near"] ?? ZERO_SVG,
    badgeCode: "CZ-NEAR",
    badgeIcon: "braces",
    badgeColors: ["#00EC97", "#10B981"],
    badgeFoil: "#A7F3D0",
  }),
  "complete-cosmos": buildDarkTheme({
    id: "cosmos",
    trackLabel: "COSMOS SDK",
    outerBg: "#0A0C1B",
    cardBg: "#10142A",
    cardGradient: "linear-gradient(135deg, #11152E 0%, #1B2145 55%, #0C0F21 100%)",
    borderColor: "#818CF8",
    innerBorderColor: "#3730A3",
    accentColor: "#C7D2FE",
    secondaryAccent: "#A78BFA",
    sealBg: "#1B1E3E",
    sealBorder: "#818CF8",
    sealText: "#E0E7FF",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["cosmos"] ?? RUST_SVG,
    badgeCode: "CZ-ATOM",
    badgeIcon: "sparkles",
    badgeColors: ["#818CF8", "#A78BFA"],
    badgeFoil: "#E0E7FF",
  }),
  "complete-algorand": buildDarkTheme({
    id: "algorand",
    trackLabel: "ALGORAND AVM",
    outerBg: "#090A0D",
    cardBg: "#101217",
    cardGradient: "linear-gradient(135deg, #11141B 0%, #1A1F29 55%, #0B0D12 100%)",
    borderColor: "#14B8A6",
    innerBorderColor: "#334155",
    accentColor: "#5EEAD4",
    secondaryAccent: "#F8FAFC",
    sealBg: "#112423",
    sealBorder: "#14B8A6",
    sealText: "#99F6E4",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["algorand"] ?? ZERO_SVG,
    badgeCode: "CZ-ALGO",
    badgeIcon: "layers",
    badgeColors: ["#14B8A6", "#CBD5E1"],
    badgeFoil: "#CCFBF1",
  }),
  "complete-tezos": buildLightTheme({
    id: "tezos",
    trackLabel: "TEZOS LIGO",
    outerBg: "#EBF3FF",
    cardBg: "#F9FBFF",
    cardGradient: "linear-gradient(135deg, #FFFFFF 0%, #EEF5FF 55%, #E4EEFF 100%)",
    borderColor: "#2E84FD",
    innerBorderColor: "#93C5FD",
    accentColor: "#1D4ED8",
    secondaryAccent: "#2E84FD",
    sealBg: "#EFF6FF",
    sealBorder: "#2E84FD",
    sealText: "#1E40AF",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["tezos"] ?? ZERO_SVG,
    badgeCode: "CZ-XTZ",
    badgeIcon: "landmark",
    badgeColors: ["#2E84FD", "#1D4ED8"],
    badgeFoil: "#DBEAFE",
  }),
  "complete-solidity-1": buildDarkTheme({
    id: "solidity-1",
    trackLabel: "SOLIDITY FOUNDATIONS",
    outerBg: "#071014",
    cardBg: "#0B161C",
    cardGradient: "linear-gradient(135deg, #0B161C 0%, #10242E 55%, #081217 100%)",
    borderColor: "#10B981",
    innerBorderColor: "#0E7490",
    accentColor: "#34D399",
    secondaryAccent: "#38BDF8",
    sealBg: "#0A231E",
    sealBorder: "#10B981",
    sealText: "#6EE7B7",
    logoDataUri: SOLIDITY_SVG,
    badgeCode: "CZ-SOL1",
    badgeIcon: "braces",
    badgeColors: ["#10B981", "#38BDF8"],
    badgeFoil: "#A7F3D0",
  }),
  "complete-solidity-2": buildDarkTheme({
    id: "solidity-2",
    trackLabel: "SOLIDITY ARCHITECTURE",
    outerBg: "#090A14",
    cardBg: "#101223",
    cardGradient: "linear-gradient(135deg, #101223 0%, #1C1E3A 55%, #0C0D1A 100%)",
    borderColor: "#F59E0B",
    innerBorderColor: "#4338CA",
    accentColor: "#FBBF24",
    secondaryAccent: "#818CF8",
    sealBg: "#211909",
    sealBorder: "#F59E0B",
    sealText: "#FDE68A",
    logoDataUri: SOLIDITY_SVG,
    badgeCode: "CZ-SOL2",
    badgeIcon: "crown",
    badgeColors: ["#F59E0B", "#818CF8"],
    badgeFoil: "#FEF08A",
  }),
  "solidity-engineering-academy": buildLightTheme({
    id: "solidity-engineering",
    trackLabel: "SOLIDITY ENGINEERING",
    outerBg: "#F3EFE6",
    cardBg: "#FFFFFF",
    cardGradient: "linear-gradient(135deg, #FFFFFF 0%, #FAF8F2 60%, #F4EFE4 100%)",
    borderColor: "#18181B",
    innerBorderColor: "#D4D4D8",
    accentColor: "#B45309",
    secondaryAccent: "#18181B",
    sealBg: "#FFFBEB",
    sealBorder: "#B45309",
    sealText: "#92400E",
    logoDataUri: SOLIDITY_SVG,
    badgeCode: "CZ-SENG",
    badgeIcon: "braces",
    badgeColors: ["#F59E0B", "#B45309"],
    badgeFoil: "#FEF3C7",
  }),
  "complete-vyper": buildDarkTheme({
    id: "vyper",
    trackLabel: "VYPER PYTHONIC EVM",
    outerBg: "#110B1F",
    cardBg: "#17102B",
    cardGradient: "linear-gradient(135deg, #17102B 0%, #241845 55%, #110B20 100%)",
    borderColor: "#A855F7",
    innerBorderColor: "#6B21A8",
    accentColor: "#D8B4FE",
    secondaryAccent: "#34D399",
    sealBg: "#25143B",
    sealBorder: "#A855F7",
    sealText: "#E9D5FF",
    logoDataUri: VYPER_SVG,
    badgeCode: "CZ-VYP",
    badgeIcon: "braces",
    badgeColors: ["#A855F7", "#34D399"],
    badgeFoil: "#F3E8FF",
  }),
  "complete-move": buildDarkTheme({
    id: "move",
    trackLabel: "MOVE LANGUAGE",
    outerBg: "#080E14",
    cardBg: "#0D161F",
    cardGradient: "linear-gradient(135deg, #0D161F 0%, #132230 55%, #091018 100%)",
    borderColor: "#22D3EE",
    innerBorderColor: "#0E7490",
    accentColor: "#67E8F9",
    secondaryAccent: "#2DD4BF",
    sealBg: "#0B242B",
    sealBorder: "#22D3EE",
    sealText: "#A5F3FC",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["aptos"] ?? ZERO_SVG,
    badgeCode: "CZ-MOVE",
    badgeIcon: "layers",
    badgeColors: ["#22D3EE", "#2DD4BF"],
    badgeFoil: "#CFFAFE",
  }),
  "complete-rust": buildDarkTheme({
    id: "rust",
    trackLabel: "RUST SMART CONTRACTS",
    outerBg: "#140B07",
    cardBg: "#1C100A",
    cardGradient: "linear-gradient(135deg, #1C100A 0%, #2B180E 55%, #140B07 100%)",
    borderColor: "#F97316",
    innerBorderColor: "#9A3412",
    accentColor: "#FB923C",
    secondaryAccent: "#FACC15",
    sealBg: "#2E170A",
    sealBorder: "#F97316",
    sealText: "#FED7AA",
    logoDataUri: RUST_SVG,
    badgeCode: "CZ-RUST",
    badgeIcon: "zap",
    badgeColors: ["#F97316", "#FACC15"],
    badgeFoil: "#FFEDD5",
  }),
  "complete-cairo": buildDarkTheme({
    id: "cairo",
    trackLabel: "CAIRO ZK LANGUAGE",
    outerBg: "#130B1D",
    cardBg: "#191026",
    cardGradient: "linear-gradient(135deg, #191026 0%, #27163B 55%, #120B1C 100%)",
    borderColor: "#EC796B",
    innerBorderColor: "#6D28D9",
    accentColor: "#FDA4AF",
    secondaryAccent: "#D672EF",
    sealBg: "#29142B",
    sealBorder: "#EC796B",
    sealText: "#FECDD3",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["starknet"] ?? SOLIDITY_SVG,
    badgeCode: "CZ-CAIRO",
    badgeIcon: "sparkles",
    badgeColors: ["#EC796B", "#8B5CF6"],
    badgeFoil: "#FDE68A",
  }),
  "near-typescript-academy": buildDarkTheme({
    id: "near-ts",
    trackLabel: "NEAR TYPESCRIPT",
    outerBg: "#07100D",
    cardBg: "#0C1914",
    cardGradient: "linear-gradient(135deg, #0C1914 0%, #12281F 55%, #09130F 100%)",
    borderColor: "#00EC97",
    innerBorderColor: "#047857",
    accentColor: "#34D399",
    secondaryAccent: "#38BDF8",
    sealBg: "#0A251B",
    sealBorder: "#00EC97",
    sealText: "#A7F3D0",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["near"] ?? ZERO_SVG,
    badgeCode: "CZ-NRTS",
    badgeIcon: "braces",
    badgeColors: ["#00EC97", "#38BDF8"],
    badgeFoil: "#D1FAE5",
  }),
  "complete-typescript-near": buildDarkTheme({
    id: "ts-near",
    trackLabel: "TYPESCRIPT ON NEAR",
    outerBg: "#071014",
    cardBg: "#0B171D",
    cardGradient: "linear-gradient(135deg, #0B171D 0%, #10252F 55%, #081217 100%)",
    borderColor: "#38BDF8",
    innerBorderColor: "#059669",
    accentColor: "#38BDF8",
    secondaryAccent: "#00EC97",
    sealBg: "#0B242F",
    sealBorder: "#38BDF8",
    sealText: "#BAE6FD",
    logoDataUri: ECOSYSTEM_SVG_DATA_URI["near"] ?? ZERO_SVG,
    badgeCode: "CZ-TSN",
    badgeIcon: "braces",
    badgeColors: ["#38BDF8", "#00EC97"],
    badgeFoil: "#E0F2FE",
  }),
  "cross-language-evm-vs-near": buildDarkTheme({
    id: "cross-chain",
    trackLabel: "EVM VS NEAR ARCHITECTURE",
    outerBg: "#080D14",
    cardBg: "#0E1621",
    cardGradient: "linear-gradient(135deg, #0E1621 0%, #132234 55%, #0A1519 100%)",
    borderColor: "#22D3EE",
    innerBorderColor: "#0284C7",
    accentColor: "#38BDF8",
    secondaryAccent: "#00EC97",
    sealBg: "#0D2330",
    sealBorder: "#22D3EE",
    sealText: "#CFFAFE",
    logoDataUri: SOLIDITY_SVG,
    badgeCode: "CZ-XVM",
    badgeIcon: "layers",
    badgeColors: ["#22D3EE", "#00EC97"],
    badgeFoil: "#E0F2FE",
  }),
  "defi-protocol-engineering": buildDarkTheme({
    id: "defi",
    trackLabel: "DEFI PROTOCOL ENGINEERING",
    outerBg: "#06110E",
    cardBg: "#0A1A15",
    cardGradient: "linear-gradient(135deg, #0A1A15 0%, #102B22 55%, #071410 100%)",
    borderColor: "#10B981",
    innerBorderColor: "#B45309",
    accentColor: "#34D399",
    secondaryAccent: "#FBBF24",
    sealBg: "#0C291E",
    sealBorder: "#10B981",
    sealText: "#A7F3D0",
    logoDataUri: DEFI_SVG,
    badgeCode: "CZ-DEFI",
    badgeIcon: "landmark",
    badgeColors: ["#10B981", "#FBBF24"],
    badgeFoil: "#D1FAE5",
  }),
  "security-defense-arena": buildDarkTheme({
    id: "security",
    trackLabel: "SECURITY & EXPLOIT DEFENSE",
    outerBg: "#13070B",
    cardBg: "#1A0A10",
    cardGradient: "linear-gradient(135deg, #1A0A10 0%, #2B0F19 55%, #12070B 100%)",
    borderColor: "#F43F5E",
    innerBorderColor: "#9F1239",
    accentColor: "#FB7185",
    secondaryAccent: "#FBBF24",
    sealBg: "#2E0E18",
    sealBorder: "#F43F5E",
    sealText: "#FECDD3",
    logoDataUri: SECURITY_SVG,
    badgeCode: "CZ-SEC",
    badgeIcon: "shield",
    badgeColors: ["#F43F5E", "#FB923C"],
    badgeFoil: "#FFE4E6",
  }),
  "programming-from-zero": buildLightTheme({
    id: "zero",
    trackLabel: "WEB3 FOUNDATIONS",
    outerBg: "#EFF6FF",
    cardBg: "#FFFFFF",
    cardGradient: "linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 55%, #E0F2FE 100%)",
    borderColor: "#0284C7",
    innerBorderColor: "#7DD3FC",
    accentColor: "#0369A1",
    secondaryAccent: "#0EA5E9",
    sealBg: "#E0F2FE",
    sealBorder: "#0284C7",
    sealText: "#075985",
    logoDataUri: ZERO_SVG,
    badgeCode: "CZ-ZERO",
    badgeIcon: "check",
    badgeColors: ["#0EA5E9", "#0369A1"],
    badgeFoil: "#E0F2FE",
  }),
};

const FALLBACK_THEME = SLUG_TO_THEME["solidity-engineering-academy"]!;

export function getCertificateTheme(courseSlug: string): CertificateTheme {
  return SLUG_TO_THEME[courseSlug] ?? FALLBACK_THEME;
}

export function courseCredentialBadgeId(
  courseSlug: string,
  completionMode: "with_code" | "no_code"
): string {
  return completionMode === "no_code"
    ? `cert-nc:${courseSlug}`
    : `cert:${courseSlug}`;
}

export function resolveCourseCredentialBadgeMeta(
  achievementId: string,
  courseTitleLookup: (slug: string) => { title: string; language: string } | undefined
): AchievementMeta | null {
  const isNoCode = achievementId.startsWith("cert-nc:");
  const isFull = achievementId.startsWith("cert:");
  if (!isNoCode && !isFull) return null;

  const slug = achievementId.slice(isNoCode ? "cert-nc:".length : "cert:".length);
  const theme = getCertificateTheme(slug);
  const info = courseTitleLookup(slug);
  const titleBase = info?.title ?? slug.replace(/-/g, " ");

  if (isNoCode) {
    return {
      id: achievementId,
      title: `${titleBase} · No Code`,
      description: `Completed every module and lesson of ${titleBase} (No Code track).`,
      feat: `completed every module & lesson of ${titleBase} (No Code Track) on CONSINZO`,
      criteria: `Complete all lessons in ${titleBase}`,
      icon: theme.badgeIcon,
      colors: theme.badgeColors,
      foilColor: theme.badgeFoil,
      rarity: "Rare",
      track: "Ecosystem",
      code: `${theme.badgeCode}-NC`,
    };
  }

  return {
    id: achievementId,
    title: `${titleBase} · Verified`,
    description: `Completed every lesson and passed all server-verified coding challenges of ${titleBase}.`,
    feat: `earned the full Verified Credential for ${titleBase} on CONSINZO`,
    criteria: `Complete all lessons & coding challenges in ${titleBase}`,
    icon: theme.badgeIcon,
    colors: theme.badgeColors,
    foilColor: theme.badgeFoil,
    rarity: "Epic",
    track: "Ecosystem",
    code: theme.badgeCode,
  };
}

