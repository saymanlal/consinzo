import { afterEach, describe, expect, it } from "vitest";
import { absoluteUrl, getSiteUrl } from "./site";

const ENV_KEYS = [
  "NEXT_PUBLIC_APP_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_URL",
] as const;

const originalEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
});

describe("getSiteUrl", () => {
  it("strips accidental paths and trailing slashes from NEXT_PUBLIC_APP_URL", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://consinzo.vercel.app/challenges/";
    expect(getSiteUrl()).toBe("https://consinzo.vercel.app");
    expect(absoluteUrl("/sitemap.xml")).toBe("https://consinzo.vercel.app/sitemap.xml");
  });

  it("normalizes host-only NEXT_PUBLIC_APP_URL values", () => {
    process.env.NEXT_PUBLIC_APP_URL = "consinzo.vercel.app/challenges";
    expect(getSiteUrl()).toBe("https://consinzo.vercel.app");
  });

  it("falls back to VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL, then localhost", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "consinzo.vercel.app";
    expect(getSiteUrl()).toBe("https://consinzo.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL = "consinzo-preview.vercel.app";
    expect(getSiteUrl()).toBe("https://consinzo-preview.vercel.app");

    delete process.env.VERCEL_URL;
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });
});
