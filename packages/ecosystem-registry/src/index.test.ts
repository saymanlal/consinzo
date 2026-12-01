import { describe, expect, it } from "vitest";
import {
  CAPABILITY_MATRIX,
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_ARCHITECTURE_PROFILES,
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
  getCapabilitiesForEcosystem,
  getCapabilitiesForLanguage,
  getEcosystemById,
  getLanguageById,
} from "./index";

describe("@consinzo/ecosystem-registry", () => {
  it("provides architecture profiles for every core ecosystem", () => {
    for (const eco of ECOSYSTEM_REGISTRY) {
      const profile = ECOSYSTEM_ARCHITECTURE_PROFILES[eco.id];
      expect(profile).toBeDefined();
      expect(profile!.vm.length).toBeGreaterThan(3);
      expect(profile!.accountModel.length).toBeGreaterThan(3);
      expect(profile!.testingTools.length).toBeGreaterThan(0);
    }
  });

  it("validates capability matrix foreign keys and honest support gating", () => {
    const allEcosystemIds = new Set([
      ...ECOSYSTEM_REGISTRY.map((e) => e.id),
      ...DISCOVERY_ECOSYSTEM_REGISTRY.map((e) => e.id),
    ]);
    const allLanguageIds = new Set(LANGUAGE_REGISTRY.map((l) => l.id));

    for (const entry of CAPABILITY_MATRIX) {
      expect(allEcosystemIds.has(entry.ecosystemId)).toBe(true);
      expect(allLanguageIds.has(entry.languageId)).toBe(true);

      if (entry.supportStatus === "production-verified") {
        expect(entry.executionAvailability).toBe("in-process");
        const coreEco = getEcosystemById(entry.ecosystemId);
        expect(coreEco).toBeDefined();
        expect(coreEco!.supportLevel).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("supports bidirectional ecosystem-first and language-first lookups", () => {
    const rustCaps = getCapabilitiesForLanguage("rust");
    expect(rustCaps.length).toBeGreaterThanOrEqual(4);
    expect(rustCaps.some((c) => c.ecosystemId === "solana")).toBe(true);
    expect(rustCaps.some((c) => c.ecosystemId === "arbitrum")).toBe(true);

    const ethCaps = getCapabilitiesForEcosystem("ethereum-evm");
    expect(ethCaps.some((c) => c.languageId === "solidity")).toBe(true);
    expect(getLanguageById("solidity")?.classification).toBe("native-contract");
  });
});
