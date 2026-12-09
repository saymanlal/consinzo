import { beforeEach, describe, expect, it, vi } from "vitest";

const uploads: Array<{ path: string; upsert: boolean }> = [];
const state = { bucketExists: false, created: 0, inBucket: new Map<string, string>(), failUploads: false };

vi.mock("../supabase", () => ({
  getSupabaseAdminClient: () => ({
    storage: {
      listBuckets: async () => ({ data: state.bucketExists ? [{ name: "consinzo-private" }] : [] }),
      createBucket: async () => {
        state.created += 1;
        state.bucketExists = true;
        return { error: null };
      },
      from: () => ({
        list: async (prefix: string) => ({
          data: [...state.inBucket.keys()]
            .filter((k) => k.startsWith(`${prefix}/`) && !k.slice(prefix.length + 1).includes("/"))
            .map((k) => ({ name: k.slice(prefix.length + 1), id: "x" })),
          error: null,
        }),
        download: async (key: string) =>
          state.inBucket.has(key)
            ? { data: new Blob([state.inBucket.get(key)!]), error: null }
            : { data: null, error: { message: "not found" } },
        upload: async (key: string, content: string, opts: { upsert: boolean }) => {
          uploads.push({ path: key, upsert: opts.upsert });
          if (state.failUploads) return { error: { message: "network down" } };
          if (state.inBucket.has(key)) return { error: { message: "The resource already exists" } };
          state.inBucket.set(key, content);
          return { error: null };
        },
      }),
    },
  }),
}));

import { loadPrivateHiddenTestFiles, loadPrivateReferenceSolution } from "./private-assets";

const settle = () => new Promise((r) => setTimeout(r, 30));

describe("private bucket backfill", () => {
  beforeEach(() => {
    uploads.length = 0;
  });

  it("serves hidden tests from disk and copies them to the private bucket once", async () => {
    const files = await loadPrivateHiddenTestFiles("ps-factorial");
    expect(files.length).toBeGreaterThan(0);
    await settle();
    expect(state.created).toBe(1);
    expect(uploads.map((u) => u.path)).toEqual([
      "challenges/ps-factorial/evaluation/hidden/FactorialHidden.t.sol",
    ]);
    expect(uploads.every((u) => u.upsert === false)).toBe(true);
    expect(state.inBucket.get(uploads[0]!.path)).toBe(files[0]!.content);
  });

  it("copies the reference solution and its explanation, then reads them back from the bucket", async () => {
    const fromDisk = await loadPrivateReferenceSolution("ps-gcd");
    await settle();
    expect(uploads.map((u) => u.path).sort()).toEqual([
      "challenges/ps-gcd/solution/explanation.md",
      "challenges/ps-gcd/solution/reference/Gcd.sol",
    ]);
    uploads.length = 0;
    const fromBucket = await loadPrivateReferenceSolution("ps-gcd");
    await settle();
    expect(fromBucket).toEqual(fromDisk);
    expect(uploads).toEqual([]);
    expect(state.created).toBe(1);
  });

  it("still answers when the upload fails, and tries again later", async () => {
    state.failUploads = true;
    const first = await loadPrivateReferenceSolution("ps-fibonacci");
    await settle();
    expect(first?.files.length).toBeGreaterThan(0);
    const failed = uploads.length;
    expect(failed).toBeGreaterThan(0);
    state.failUploads = false;
    await loadPrivateReferenceSolution("ps-fibonacci");
    await settle();
    expect(uploads.length).toBeGreaterThan(failed);
    expect(state.inBucket.has("challenges/ps-fibonacci/solution/reference/Fibonacci.sol")).toBe(true);
  });
});
