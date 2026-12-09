import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";

/**
 * Finds a file the Solidity compiler imports. The lookup is kept as plain JavaScript text
 * because the worker threads need the very same code and are started from text: a bundler
 * rewrites compiled functions, so their source cannot be handed to a worker.
 */
const RESOLVE_IMPORT_BODY = String.raw`
  const normalized = importPath.replaceAll("\\", "/").replace(/^\.\//, "");
  if (fileMap.has(normalized)) return { contents: fileMap.get(normalized) };
  // Relative imports like "../src/Token.sol", "evaluation/src/Token.sol" or "./Vm.sol"
  const srcSuffix = normalized.includes("/src/") ? "src/" + normalized.split("/src/").pop() : "";
  const testSuffix = normalized.includes("/test/") ? "test/" + normalized.split("/test/").pop() : "";
  const candidates = [
    normalized.replace(/^(\.\.\/)+/, ""),
    normalized.replace(/^\.\//, "forge-std/"),
    srcSuffix,
    testSuffix,
    "src/" + normalized,
    "test/" + normalized,
  ];
  for (const candidate of candidates) {
    if (candidate && fileMap.has(candidate)) return { contents: fileMap.get(candidate) };
  }
  return { error: "File not found in project workspace: " + importPath };
`;

export const resolveProjectImport = new Function("fileMap", "importPath", RESOLVE_IMPORT_BODY) as (
  fileMap: Map<string, string>,
  importPath: string
) => { contents: string } | { error: string };

/**
 * Compiling Solidity takes a few hundred milliseconds of pure CPU. Done on the server's main
 * thread it freezes every other request for that long, so with many people running code at
 * once the waits add up. This pool compiles on worker threads instead: the main thread stays
 * free to answer other requests and several compiles run side by side on a multi-core host.
 *
 * It is strictly an optimisation. If the workers cannot start, crash or take too long, the
 * caller gets `null` and compiles on the main thread exactly as before.
 *
 * CONSINZO_COMPILE_WORKERS sets the number of workers (0 turns the pool off). Without it the
 * pool uses up to two workers on an ordinary server and stays off on serverless hosts.
 * /api/v1/health reports what the pool is doing under execution.compileWorkers.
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
const COMPILER_PACKAGE = ["so", "lc"];
let solcPath: string | null | undefined;
let lastProblem = "";
let loggedProblem = "";
function note(problem: string) {
  lastProblem = problem.slice(0, 300);
  if (lastProblem !== loggedProblem) {
    loggedProblem = lastProblem;
    console.warn(`[consinzo] compile workers: ${lastProblem}. Compiling on the main thread instead.`);
  }
}
let completed = 0;

function poolSize(): number {
  const raw = process.env.CONSINZO_COMPILE_WORKERS;
  if (raw !== undefined && raw !== "") {
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 ? Math.min(n, 8) : 0;
  }
  // Tests compile on the main thread unless they ask for workers.
  if (process.env.VITEST) return 0;
  // Each worker holds its own copy of the compiler (about 140 MB). Serverless functions have
  // a fixed memory limit, so there the pool is used only when the variable asks for it.
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) return 0;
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
    // Looked up on disk by hand, walking up like Node does: inside a bundled server the
    // usual module lookup is replaced by the bundler's own and cannot give a file path.
    try {
      let dir = fs.realpathSync(base);
      for (;;) {
        const pkgDir = path.join(dir, "node_modules", COMPILER_PACKAGE.join(""));
        const manifest = path.join(pkgDir, "package.json");
        if (fs.existsSync(manifest)) {
          const main = (JSON.parse(fs.readFileSync(manifest, "utf8")) as { main?: string }).main;
          const entry = path.join(pkgDir, main ?? "index.js");
          if (fs.existsSync(entry)) {
            solcPath = fs.realpathSync(entry);
            return solcPath;
          }
        }
        // pnpm keeps every package under node_modules/.pnpm/<name>@<version>/node_modules.
        const store = path.join(dir, "node_modules", ".pnpm");
        if (fs.existsSync(store)) {
          const prefix = `${COMPILER_PACKAGE.join("")}@`;
          for (const name of fs.readdirSync(store)) {
            if (!name.startsWith(prefix)) continue;
            const entry = path.join(store, name, "node_modules", COMPILER_PACKAGE.join(""), "index.js");
            if (fs.existsSync(entry)) {
              solcPath = fs.realpathSync(entry);
              return solcPath;
            }
          }
        }
        const parent = path.dirname(dir);
        if (parent === dir) break;
        dir = parent;
      }
    } catch {
      // try the next place
    }
  }
  note("the compiler package was not found on disk");
  solcPath = null;
  return null;
}

function workerSource(): string {
  return `
const { parentPort, workerData } = require("node:worker_threads");
const solc = require(workerData.solcPath);
const resolveProjectImport = new Function("fileMap", "importPath", workerData.resolveBody);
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
    const worker = new Worker(workerSource(), { eval: true, workerData: { solcPath: file, resolveBody: RESOLVE_IMPORT_BODY } });
    const slot: PoolWorker = { worker, job: null };
    worker.on("message", (msg: { raw?: string; error?: string }) => {
      if (typeof msg.raw === "string") completed += 1;
      else note(`worker compile failed: ${msg.error ?? "unknown"}`);
      finish(slot, typeof msg.raw === "string" ? msg.raw : null);
      pump();
    });
    worker.on("error", (err) => {
      note(`worker crashed: ${err.message}`);
      retire(slot, RETRY_AFTER_FAILURE_MS);
    });
    worker.on("exit", () => {
      retire(slot, 0);
      pump();
    });
    // The pool must never keep the process alive on its own.
    worker.unref();
    workers.push(slot);
    return slot;
  } catch (err) {
    note(`worker could not start: ${err instanceof Error ? err.message : String(err)}`);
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
  // When the pool is off nothing is looked up, so there is nothing to be unhealthy about.
  if (poolSize() === 0) return { enabled: false as const };
  return {
    enabled: true as const,
    size: poolSize(),
    workers: workers.length,
    queued: queue.length,
    completed,
    compilerFound: Boolean(findSolc()),
    paused: Date.now() < disabledUntil,
    healthy: lastProblem === "",
  };
}

export async function shutdownCompilePool() {
  for (const slot of [...workers]) retire(slot, 0);
}
