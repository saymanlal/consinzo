import fs from "node:fs";
import path from "node:path";
import type { ProjectFile } from "@consinzo/shared";
import { getSupabaseAdminClient } from "../supabase";
import { normalizeSlug } from "./normalization";
import { getChallengesRootOrThrow, readDirectoryFiles } from "./queries";

const PRIVATE_BUCKET = process.env.CONSINZO_PRIVATE_BUCKET || "consinzo-private";

async function downloadBucketFolder(
  prefix: string,
  mountPrefix: string
): Promise<Array<{ path: string; content: string }> | null> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return null;

  try {
    const { data: entries, error } = await supabase.storage
      .from(PRIVATE_BUCKET)
      .list(prefix, { limit: 100 });
    if (error || !entries || entries.length === 0) {
      return null;
    }

    // All files of a suite at once: one slow round trip instead of one per file.
    const downloaded = await Promise.all(
      entries
        .filter((entry) => entry.name && entry.id !== null) // skip folder placeholders
        .map(async (entry) => {
          const { data: blob, error: dlErr } = await supabase.storage
            .from(PRIVATE_BUCKET)
            .download(`${prefix}/${entry.name}`);
          if (dlErr || !blob) return null;
          return { path: `${mountPrefix}${entry.name}`, content: await blob.text() };
        })
    );
    const files = downloaded.filter((f): f is { path: string; content: string } => f !== null);
    return files.length > 0 ? files.sort((a, b) => a.path.localeCompare(b.path)) : null;
  } catch {
    return null;
  }
}

/**
 * Copies a challenge's private files into the private bucket when they are not there yet, so
 * a newly published challenge reaches the bucket by itself the first time it is used. It is
 * best effort and never delays or fails the request: the files were already read from disk.
 * Files already in the bucket are left as they are.
 */
const backfilled = new Set<string>();
let bucketEnsured: Promise<void> | null = null;

export function backfillPrivateBucket(
  prefix: string,
  files: Array<{ name: string; content: string }>
): Promise<void> {
  const supabase = getSupabaseAdminClient();
  if (!supabase || files.length === 0 || backfilled.has(prefix)) return Promise.resolve();
  backfilled.add(prefix);
  return (async () => {
    try {
      bucketEnsured ??= (async () => {
        const { data: buckets } = await supabase.storage.listBuckets();
        if (buckets && !buckets.some((b) => b.name === PRIVATE_BUCKET)) {
          await supabase.storage.createBucket(PRIVATE_BUCKET, { public: false });
        }
      })();
      await bucketEnsured;
      const results = await Promise.all(
        files.map((file) =>
          supabase.storage
            .from(PRIVATE_BUCKET)
            .upload(`${prefix}/${file.name}`, file.content, {
              contentType: "text/plain; charset=utf-8",
              upsert: false,
            })
        )
      );
      // "Already exists" is fine. Anything else is retried the next time this is needed.
      if (results.some((r) => r.error && !/exist|duplicate/i.test(r.error.message))) {
        backfilled.delete(prefix);
      }
    } catch {
      backfilled.delete(prefix);
      bucketEnsured = null;
    }
  })();
}

/**
 * SERVER-ONLY: Loads private hidden evaluation tests.
 * Priority:
 *   1. Private Supabase Storage bucket (`consinzo-private/challenges/<slug>/evaluation/hidden`)
 *   2. Local filesystem (`content/challenges/<slug>/evaluation/hidden`)
 */
export async function loadPrivateHiddenTestFiles(rawSlug: string): Promise<ProjectFile[]> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return [];

  const now = Date.now();
  const cached = hiddenSuiteCache.get(slug);
  if (cached && cached.expiresAt > now) return cached.files;

  const files = await loadHiddenTestFilesUncached(slug);
  // An empty result is not cached: it usually means storage was briefly unreachable.
  if (files.length > 0) {
    if (hiddenSuiteCache.size >= HIDDEN_SUITE_CACHE_MAX) {
      for (const [key, entry] of hiddenSuiteCache) {
        if (entry.expiresAt <= now) hiddenSuiteCache.delete(key);
      }
      if (hiddenSuiteCache.size >= HIDDEN_SUITE_CACHE_MAX) hiddenSuiteCache.clear();
    }
    hiddenSuiteCache.set(slug, { files, expiresAt: now + HIDDEN_SUITE_CACHE_TTL_MS });
  }
  return files;
}

/**
 * Hidden suites change only when a challenge is republished, so each server instance keeps
 * them for a few minutes. Without this every submission re-downloads the same files.
 */
const HIDDEN_SUITE_CACHE_TTL_MS = 5 * 60 * 1000;
const HIDDEN_SUITE_CACHE_MAX = 300;
const hiddenSuiteCache = new Map<string, { files: ProjectFile[]; expiresAt: number }>();

async function loadHiddenTestFilesUncached(slug: string): Promise<ProjectFile[]> {
  const remote = await downloadBucketFolder(
    `challenges/${slug}/evaluation/hidden`,
    "evaluation/hidden/"
  );
  if (remote && remote.length > 0) {
    return remote;
  }

  try {
    const dir = path.join(getChallengesRootOrThrow(), slug, "evaluation", "hidden");
    const local = readDirectoryFiles(dir, "evaluation/hidden/");
    void backfillPrivateBucket(
      `challenges/${slug}/evaluation/hidden`,
      local
        .map((f) => ({ name: f.path.slice("evaluation/hidden/".length), content: f.content }))
        .filter((f) => !f.name.includes("/"))
    );
    return local;
  } catch {
    return [];
  }
}

/**
 * SERVER-ONLY: Loads protected reference solution & explanation.
 * Priority:
 *   1. Private Supabase Storage bucket (`consinzo-private/challenges/<slug>/solution`)
 *   2. Local filesystem (`content/challenges/<slug>/solution`)
 */
export async function loadPrivateReferenceSolution(rawSlug: string): Promise<{
  files: Array<{ path: string; content: string }>;
  explanationMarkdown: string;
} | null> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return null;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const remoteFiles = await downloadBucketFolder(
      `challenges/${slug}/solution/reference`,
      "src/"
    );
    if (remoteFiles && remoteFiles.length > 0) {
      let explanationMarkdown = "";
      try {
        const { data: expBlob } = await supabase.storage
          .from(PRIVATE_BUCKET)
          .download(`challenges/${slug}/solution/explanation.md`);
        if (expBlob) explanationMarkdown = await expBlob.text();
      } catch {
        // optional explanation
      }
      return { files: remoteFiles, explanationMarkdown };
    }
  }

  try {
    const dir = path.join(getChallengesRootOrThrow(), slug);
    const refDir = path.join(dir, "solution", "reference");
    if (!fs.existsSync(refDir)) return null;
    const expPath = path.join(dir, "solution", "explanation.md");
    const files = readDirectoryFiles(refDir, "src/");
    const explanationMarkdown = fs.existsSync(expPath) ? fs.readFileSync(expPath, "utf8") : "";
    void backfillPrivateBucket(
      `challenges/${slug}/solution/reference`,
      files
        .map((f) => ({ name: f.path.slice("src/".length), content: f.content }))
        .filter((f) => !f.name.includes("/"))
    );
    if (explanationMarkdown) {
      void backfillPrivateBucket(`challenges/${slug}/solution`, [
        { name: "explanation.md", content: explanationMarkdown },
      ]);
    }
    return { files, explanationMarkdown };
  } catch {
    return null;
  }
}
