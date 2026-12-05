import { describe, expect, it } from "vitest";
import { ImageResponse } from "next/og";
import { renderBadgeOgCard } from "@/components/badge-og-card";
import { ACHIEVEMENT_CATALOG } from "./achievements";
import { AVATAR_PRESETS, getAvatarPreset, isValidAvatarValue } from "./avatars";
import { computeStreakStats } from "./data-adapter";
import {
  formatDeveloperHandle,
  HANDLE_EXTENSIONS,
  isValidHandleExtension,
} from "./handle-extensions";
import { SUPPORTED_LANGUAGES } from "./i18n-catalog";
import { translateUiText } from "./i18n-phrases";
import { ProfileSearchEngine, type SearchableProfile } from "./profile-search";
import {
  buildCaption,
  buildRedditBody,
  buildShareTitle,
  CAPTION_TONES,
  SHARE_PLATFORMS,
  toUnicodeBold,
  type ShareSubject,
} from "./share";

const url = "https://consinzo.example/u/sol_architect?badge=defi-protocol-builder";
const base: ShareSubject = {
  displayName: "Alex Rivera",
  username: "sol_architect",
  totalPoints: 1850,
  challengesCompleted: 12,
  securityMissionsCompleted: 5,
  badgeCount: 6,
  streakDays: 7,
};

describe("Share captions & badge formatting", () => {
  it("stays inside free-tier character limits for every network, badge, and tone", () => {
    const subjects: ShareSubject[] = [
      base,
      {
        ...base,
        totalPoints: 0,
        challengesCompleted: 0,
        securityMissionsCompleted: 0,
        badgeCount: 0,
        streakDays: 0,
      },
      ...Object.values(ACHIEVEMENT_CATALOG).map((m) => ({
        ...base,
        badge: { title: m.title, feat: m.feat, track: m.track, rarity: m.rarity },
      })),
    ];

    for (const subject of subjects) {
      for (const platform of SHARE_PLATFORMS) {
        for (const tone of CAPTION_TONES) {
          const caption = buildCaption(subject, platform.id, tone.id, url);
          const linkCost = platform.id === "x" ? 23 : url.length;
          expect(caption.length + linkCost + 1, `${platform.id}/${tone.id}`).toBeLessThanOrEqual(
            platform.limit
          );
          expect(caption.trim().length).toBeGreaterThan(10);
          expect(caption).not.toMatch(/undefined|NaN|\[object/);
          // Strictly forbid -- / em-dash / en-dash and markdown ** or __ bold
          expect(caption).not.toMatch(/--|—|–/);
          expect(caption).not.toContain("**");
          expect(caption).not.toContain("__");
          // First line uses Unicode Mathematical Bold characters
          const firstLine = caption.split("\n")[0];
          expect(firstLine).toMatch(/[\u{1D5D4}-\u{1D7F5}]/u);
        }
      }
    }
  });

  it("only states verified numbers and never invents activity for a fresh profile", () => {
    const fresh: ShareSubject = {
      ...base,
      totalPoints: 0,
      challengesCompleted: 0,
      securityMissionsCompleted: 0,
      badgeCount: 0,
      streakDays: 0,
    };
    for (const tone of CAPTION_TONES) {
      const caption = buildCaption(fresh, "linkedin", tone.id, url);
      expect(caption).not.toMatch(/\d+ (challenge|security mission|verified point)/);
    }
    const caption = buildCaption(base, "linkedin", "technical", url);
    expect(caption).toContain("12 challenges passed");
    expect(caption).toContain("5 security missions cleared");
    expect(caption).toContain("1,850 verified points");
  });

  it("supports LinkedIn, X, Instagram, Reddit, and composer links cleanly", () => {
    for (const platform of SHARE_PLATFORMS) {
      for (const tone of CAPTION_TONES) {
        for (const shareKind of ["post", "card"] as const) {
          const caption = buildCaption({ ...base, shareKind }, platform.id, tone.id, url);
          expect(caption).not.toContain("#");
          expect(caption.endsWith("@consinzoislive")).toBe(true);
        }
      }
    }

    const title = buildShareTitle(base);
    expect(title.length).toBeLessThanOrEqual(300);
    expect(title).not.toMatch(/--|—|–|\*\*/);

    const redditBody = buildRedditBody(base, url);
    expect(redditBody).not.toMatch(/--|—|–|\*\*/);
    expect(redditBody.split("\n")[0]).toMatch(/[\u{1D5D4}-\u{1D7F5}]/u);

    expect(toUnicodeBold("CONSINZO")).toBe("𝗖𝗢𝗡𝗦𝗜𝗡𝗭𝗢");

    for (const platform of SHARE_PLATFORMS) {
      const link = platform.compose("Hello & goodbye #1", url, title);
      expect(() => new URL(link)).not.toThrow();
      expect(link.startsWith("https://")).toBe(true);
    }
  });

  it("computes consecutive UTC streaks and catalog rare/streak/legend tiers", () => {
    expect(Object.keys(ACHIEVEMENT_CATALOG).length).toBeGreaterThanOrEqual(15);
    expect(ACHIEVEMENT_CATALOG["streak-spark-3"]?.rarity).toBe("Streak");
    expect(ACHIEVEMENT_CATALOG["legend-grand-auditor"]?.rarity).toBe("Legend");
    expect(ACHIEVEMENT_CATALOG["zero-hint-purist"]?.rarity).toBe("Rare");

    const refNow = Date.UTC(2026, 11, 4, 15, 0, 0);
    const streak = computeStreakStats(
      [
        "2026-12-01T10:00:00Z",
        "2026-12-02T12:00:00Z",
        "2026-12-02T18:00:00Z",
        "2026-12-03T09:00:00Z",
        "2026-12-04T11:00:00Z",
      ],
      refNow
    );
    expect(streak.currentDays).toBe(4);
    expect(streak.longestDays).toBe(4);
  });

  it("validates Web3/dev avatar presets, custom photos, and optional Web3 handle extensions", () => {
    expect(AVATAR_PRESETS.length).toBeGreaterThanOrEqual(28);
    expect(getAvatarPreset("preset:eth-diamond")?.label).toBe("ETH Crystal");
    expect(getAvatarPreset("preset:dev-shell")?.category).toBe("developer");
    expect(getAvatarPreset("preset:cyber-prism")?.id).toBe("preset:eth-diamond");
    expect(isValidAvatarValue("")).toBe(true);
    expect(isValidAvatarValue("preset:sol-velocity")).toBe(true);
    expect(isValidAvatarValue("https://example.com/avatar.png")).toBe(true);
    expect(isValidAvatarValue("data:image/webp;base64,UklGRh4AAABXRUJQ")).toBe(true);
    // Reject unsafe SVG data URLs, javascript URLs, and plain http
    expect(isValidAvatarValue("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isValidAvatarValue("http://example.com/avatar.png")).toBe(false);
    expect(isValidAvatarValue("javascript:alert(1)")).toBe(false);

    // Web3 handle extensions
    for (const ext of [".eth", ".sol", ".bnb", ".arb", ".poly", ".mon", ".rbh", ".near"]) {
      expect(isValidHandleExtension(ext)).toBe(true);
    }
    expect(HANDLE_EXTENSIONS.length).toBeGreaterThanOrEqual(15);
    expect(isValidHandleExtension(".invalidext")).toBe(false);
    expect(formatDeveloperHandle("alice_dev", ".eth")).toBe("@alice_dev.eth");
    expect(formatDeveloperHandle("alice_dev", "")).toBe("@alice_dev");
  });

  it("translates platform UI across languages while preserving coding syntax and identifiers", () => {
    expect(SUPPORTED_LANGUAGES.length).toBeGreaterThanOrEqual(10);
    for (const code of ["hi", "es", "fr", "zh", "ru", "ja", "de", "pt", "ko"] as const) {
      expect(translateUiText("Settings", code)).not.toBe("Settings");
      expect(translateUiText("Build. Test. Break. Master.", code)).not.toBe(
        "Build. Test. Break. Master."
      );
      // Code blocks / identifiers / addresses / CLI commands / handles must remain verbatim
      expect(translateUiText("0x742d35Cc6634C0532925a3b844Bc454e4438f44e", code)).toBe(
        "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"
      );
      expect(translateUiText("@alice_dev.eth", code)).toBe("@alice_dev.eth");
      expect(translateUiText("consinzo test erc20-token-vault", code)).toBe(
        "consinzo test erc20-token-vault"
      );
    }
    const hiDesc = translateUiText("Implement Solidity ERC-20 smart contract challenges", "hi");
    expect(hiDesc).toContain("Solidity");
    expect(hiDesc).toContain("ERC-20");
    expect(hiDesc).not.toContain("challenges");
  });

  it("includes expanded normal/Core + Community badges and Profile Card captions", () => {
    for (const id of [
      "token-minter",
      "security-spotter",
      "protocol-apprentice",
      "early-explorer",
      "near-starter",
      "social-connector",
    ]) {
      expect(ACHIEVEMENT_CATALOG[id]?.rarity).toBe("Core");
    }
    expect(ACHIEVEMENT_CATALOG["community-favorite"]?.track).toBe("Community");

    const cardCaption = buildCaption({ ...base, shareKind: "card" }, "x", "proud", url);
    expect(cardCaption).not.toMatch(/--|—|–|\*\*/);
    expect(cardCaption.length + 24).toBeLessThanOrEqual(280);
  });

  it("indexes profiles for no-@ handle.ext lookup, partial prefixes, and close fuzzy references", () => {
    const sample: SearchableProfile[] = [
      {
        username: "saymanlal",
        displayName: "Sayman Lal",
        handleExtension: ".dev",
        avatarUrl: "",
        walletAddress: "0xAbC1230000000000000000000000000000009999",
        city: "Bengaluru",
        country: "India",
        totalPoints: 2400,
        challengesCompleted: 14,
      },
      {
        username: "alice_sec",
        displayName: "Alice Protocol",
        handleExtension: ".sol",
        avatarUrl: "",
        walletAddress: "0x1111111111111111111111111111111111111111",
        city: "Zurich",
        country: "Switzerland",
        totalPoints: 1850,
        challengesCompleted: 10,
      },
      {
        username: "sayman_rust",
        displayName: "Sayman NEAR",
        handleExtension: ".near",
        avatarUrl: "",
        city: "",
        country: "",
        totalPoints: 900,
        challengesCompleted: 5,
      },
    ];

    const engine = new ProfileSearchEngine(sample);
    // O(1) exact address lookup (case-insensitive)
    const byWallet = engine.search("0xabc1230000000000000000000000000000009999", 5);
    expect(byWallet).toHaveLength(1);
    expect(byWallet[0]?.username).toBe("saymanlal");

    // Direct handle.extension lookup WITHOUT @ prefix
    const byFullHandle = engine.search("saymanlal.dev", 5);
    expect(byFullHandle[0]?.username).toBe("saymanlal");

    // Prefix search "say" puts highest-ranked best match first + references below
    const byPrefix = engine.search("say", 5);
    expect(byPrefix.map((p) => p.username)).toEqual(["saymanlal", "sayman_rust"]);

    // Close fuzzy typo reference ("saymn" -> finds saymanlal & sayman_rust)
    const byTypo = engine.search("saymn", 5);
    expect(byTypo[0]?.username).toBe("saymanlal");

    // Name token prefix lookup
    const byName = engine.search("protocol", 5);
    expect(byName.map((p) => p.username)).toEqual(["alice_sec"]);
  });

  it("renders built-in Web3 preset avatars cleanly inside collectible Profile Card PNGs", async () => {
    for (const presetId of ["preset:eth-diamond", "preset:dev-rust", "preset:zk-snark"]) {
      const res = new ImageResponse(
        renderBadgeOgCard({
          meta: null,
          displayName: "Sayman Lal",
          handle: "@sayman_lal.eth",
          isSquare: false,
          stats: [
            { label: "VERIFIED PTS", value: "2,400" },
            { label: "PASSED", value: "14" },
          ],
          profile: {
            avatarUrl: presetId,
            location: "Bengaluru, India",
            followersCount: 12,
            followingCount: 5,
            reactionsTotal: 9,
          },
        }),
        { width: 1200, height: 630 }
      );
      const bytes = await res.arrayBuffer();
      expect(bytes.byteLength).toBeGreaterThan(5000);
    }
  });

  it("eliminates English UI words across non-Latin scripts while keeping coding tokens intact", () => {
    const uiSentences = [
      "The Engineering Platform",
      "Build. Test. Break. Master.",
      "Share Profile",
      "Profile Card",
      "Public Portfolio",
      "Verified Score",
      "Challenges Passed",
      "Security Missions",
      "Following",
      "Followers",
      "Reactions",
      "Explore",
      "Get Started",
      "Proprietary software. All rights reserved.",
    ];
    for (const lang of ["hi", "zh", "ru", "ja", "ko"] as const) {
      for (const s of uiSentences) {
        const out = translateUiText(s, lang);
        // Must contain non-ASCII translated characters and zero untouched English words (except allowed brand/code)
        expect(out, `${lang}: ${s}`).not.toMatch(/\b(Platform|Engineering|Share|Profile|Card|Following|Followers|Reactions|Explore|Started|Software|Reserved)\b/);
      }
      const codeMixed = translateUiText("Write real Solidity contracts against EVM", lang);
      expect(codeMixed).toContain("Solidity");
      expect(codeMixed).toContain("EVM");
      expect(codeMixed).not.toMatch(/\b(Write|real|contracts|against)\b/i);
    }
  });
});
