import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";

/**
 * Finds a file the Solidity compiler imports. It must not use anything outside its own
 * body: its text is also sent to the worker threads, which run the same lookup.
 */
export function resolveProjectImport(
  fileMap: Map<string, string>,
  importPath: string
): { contents: string } | { error: string } {
  const normalized = importPath.replaceAll("\\", "/").replace(/^\.\//, "");
  if (fileMap.has(normalized)) {
    return { contents: fileMap.get(normalized)! };
  }
  // Resolve relative imports like "../src/Token.sol", "evaluation/src/Token.sol", or "./Vm.sol"
  const srcSuffix = normalized.includes("/src/") ? `src/${normalized.split("/src/").pop()}` : "";
  const testSuffix = normalized.includes("/test/") ? `test/${normalized.split("/test/").pop()}` : "";
  for (const candidate of [
    normalized.replace(/^(\.\.\/)+/, ""),
    normalized.replace(/^\.\//, "forge-std/"),
    srcSuffix,
    testSuffix,
    `src/${normalized}`,
    `test/${normalized}`,
  ]) {
    if (candidate && fileMap.has(candidate)) {
      return { contents: fileMap.get(candidate)! };
    }
  }
  return { error: `File not found in project workspace: ${importPath}` };
}

/**
 * Compiling Solidity takes a few hundred milliseconds of pure CPU. Done on the server's main
 * thread it freezes every other request for that long, so with many people running code at
 * once the waits add up. This pool compiles on worker threads instead: the main thread stays
 * free to answer other requests and several compiles run side by side on a multi-core host.
 *
 * It is strictly an optimisation. If the workers cannot start, crash or take too long, the
 * caller gets `null` and compiles on the main thread exactly as before.
 *
 * CONSINZO_COMPILE_WORKERS sets the number of workers (0 turns the pool off).
 */

const JOB_TIMEOUT_MS = 30_000;
const RETRY_AFTER_FAILURE_MS = 60_000;

interface Job {
  input: string;
  files: Array<[string, string]>;
  resolve: (raw: string | null) => void;
  timer?: NodeJS.Timeout;
}

interface PoolWorker {
  worker: Worker;
  job: Job | null;
}

const workers: PoolWorker[] = [];
const queue: Job[] = [];
let disabledUntil = 0;
let solcPath: string | null | undefined;

function poolSize(): number {
  const raw = process.env.CONSINZO_COMPILE_WORKERS;
  if (raw !== undefined && raw !== "") {
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 ? Math.min(n, 8) : 0;
  }
  // Tests compile on the main thread unless they ask for workers.
  if (process.env.VITEST) return 0;
  return Math.max(1, Math.min(2, os.availableParallelism() - 1));
}

/** The compiler is loaded by path inside the workers, from wherever this app installed it. */
function findSolc(): string | null {
  if (solcPath !== undefined) return solcPath;
  const cwd = process.cwd();
  const bases = [
    path.join(cwd, "node_modules/@consinzo/runner-evm"),
    path.join(cwd, "runners/evm"),
    path.join(cwd, "../../runners/evm"),
    cwd,
  ];
  for (const base of bases) {
    try {
      const real = fs.realpathSync(base);
      solcPath = createRequire(path.join(real, "noop.js")).resolve("solc");
      return solcPath;
    } catch {
      // try the next place
    }
  }
  solcPath = null;
  return null;
}

function workerSource(): string {
  return `
const { parentPort, workerData } = require("node:worker_threads");
const solc = require(workerData.solcPath);
const resolveProjectImport = ${resolveProjectImport.toString()};
parentPort.on("message", (job) => {
  try {
    const fileMap = new Map(job.files);
    const raw = solc.compile(job.input, { import: (p) => resolveProjectImport(fileMap, p) });
    parentPort.postMessage({ raw });
  } catch (err) {
    parentPort.postMessage({ error: String(err && err.message ? err.message : err) });
  }
});
`;
}

function finish(slot: PoolWorker, raw: string | null) {
  const job = slot.job;
  slot.job = null;
  if (job) {
    if (job.timer) clearTimeout(job.timer);
    job.resolve(raw);
  }
}

function retire(slot: PoolWorker, pauseMs: number) {
  const at = workers.indexOf(slot);
  if (at >= 0) workers.splice(at, 1);
  finish(slot, null);
  void slot.worker.terminate().catch(() => undefined);
  if (pauseMs > 0) {
    disabledUntil = Date.now() + pauseMs;
    // Nothing waits on a pool that is paused: queued work goes back to the main thread.
    for (const job of queue.splice(0)) job.resolve(null);
  }
}

function spawn(file: string): PoolWorker | null {
  try {
    const worker = new Worker(workerSource(), { eval: true, workerData: { solcPath: file } });
    const slot: PoolWorker = { worker, job: null };
    worker.on("message", (msg: { raw?: string; error?: string }) => {
      finish(slot, typeof msg.raw === "string" ? msg.raw : null);
      pump();
    });
    worker.on("error", () => retire(slot, RETRY_AFTER_FAILURE_MS));
    worker.on("exit", () => {
      retire(slot, 0);
      pump();
    });
    // The pool must never keep the process alive on its own.
    worker.unref();
    workers.push(slot);
    return slot;
  } catch {
    disabledUntil = Date.now() + RETRY_AFTER_FAILURE_MS;
    return null;
  }
}

function pump() {
  while (queue.length > 0) {
    const file = findSolc();
    let slot = workers.find((w) => w.job === null) ?? null;
    if (!slot && file && workers.length < poolSize()) slot = spawn(file);
    if (!slot) {
      if (workers.length === 0) for (const job of queue.splice(0)) job.resolve(null);
      return;
    }
    const job = queue.shift()!;
    slot.job = job;
    const busy = slot;
    job.timer = setTimeout(() => {
      retire(busy, 0);
      pump();
    }, JOB_TIMEOUT_MS);
    slot.worker.postMessage({ input: job.input, files: job.files });
  }
}

/** Compiles on a worker thread. Resolves to `null` when the caller should compile itself. */
export function compileInPool(input: string, fileMap: Map<string, string>): Promise<string | null> {
  if (poolSize() === 0 || Date.now() < disabledUntil || !findSolc()) return Promise.resolve(null);
  return new Promise((resolve) => {
    queue.push({ input, files: [...fileMap.entries()], resolve });
    pump();
  });
}

/** For tests and diagnostics. */
export function compilePoolStats() {
  return { workers: workers.length, queued: queue.length, size: poolSize(), solcFound: Boolean(findSolc()) };
}

export async function shutdownCompilePool() {
  for (const slot of [...workers]) retire(slot, 0);
}
