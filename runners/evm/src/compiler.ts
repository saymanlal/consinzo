/// <reference path="./solc.d.ts" />
import crypto from "node:crypto";
import solc from "solc";
import type { CompilerDiagnostic } from "@consinzo/execution-sdk";
import type { ProjectFile } from "@consinzo/shared";
import { compileInPool, resolveProjectImport } from "./compile-pool";
import { FORGE_STD_TEST_SOL, FORGE_STD_VM_SOL } from "./sol-stdlib";

export interface CompiledContractArtifact {
  sourcePath: string;
  contractName: string;
  abi: unknown[];
  bytecode: string;
  deployedBytecode: string;
}

export interface SolcCompilationOutput {
  compiled: boolean;
  compilerVersion: string;
  diagnostics: CompilerDiagnostic[];
  contracts: CompiledContractArtifact[];
}

interface SolcRawError {
  severity: "error" | "warning" | "info";
  formattedMessage: string;
  message: string;
  errorCode?: string;
  sourceLocation?: {
    file: string;
    start: number;
    end: number;
  };
}

function computeLineCol(content: string, offset: number): { line: number; column: number } {
  const safeOffset = Math.max(0, Math.min(offset, content.length));
  const slice = content.slice(0, safeOffset);
  const lines = slice.split("\n");
  return {
    line: lines.length,
    column: (lines[lines.length - 1]?.length ?? 0) + 1,
  };
}

/**
 * Compiling is by far the most expensive step of a run and it blocks the server while it
 * works. The output depends only on the source files, so identical projects are compiled
 * once: "Run tests" followed by "Submit" with unchanged code, a repeated run, or many people
 * running the same starter all reuse the first result.
 */
const COMPILE_CACHE_MAX = 96;
const compileCache = new Map<string, SolcCompilationOutput>();

function projectKey(fileMap: Map<string, string>): string {
  const hash = crypto.createHash("sha256");
  for (const filePath of [...fileMap.keys()].sort()) {
    const content = fileMap.get(filePath)!;
    hash.update(`${filePath.length}:${filePath}:${content.length}:`);
    hash.update(content);
  }
  return hash.digest("hex");
}

function toFileMap(files: ProjectFile[]): Map<string, string> {
  const fileMap = new Map<string, string>();
  for (const f of files) {
    const normalized = f.path.replaceAll("\\", "/").replace(/^\.\//, "");
    if (normalized.endsWith(".sol")) {
      fileMap.set(normalized, f.content);
    }
  }
  return fileMap;
}

function readCache(key: string): SolcCompilationOutput | null {
  const cached = compileCache.get(key);
  if (!cached) return null;
  // Refresh its position so the most used projects stay cached.
  compileCache.delete(key);
  compileCache.set(key, cached);
  return structuredClone(cached);
}

function writeCache(key: string, output: SolcCompilationOutput) {
  if (compileCache.size >= COMPILE_CACHE_MAX) {
    compileCache.delete(compileCache.keys().next().value as string);
  }
  compileCache.set(key, output);
}

/** Compiles on the calling thread. Kept for scripts and tests; servers use the async form. */
export function compileSolidityProject(files: ProjectFile[]): SolcCompilationOutput {
  const fileMap = toFileMap(files);
  const key = projectKey(fileMap);
  const cached = readCache(key);
  if (cached) return cached;
  const input = buildSolcInput(fileMap);
  const output = parseSolcOutput(compileOnThisThread(input, fileMap), fileMap);
  writeCache(key, output);
  return structuredClone(output);
}

/** Identical projects being compiled at the same moment share one compile. */
const inFlight = new Map<string, Promise<SolcCompilationOutput>>();

/**
 * Compiles without blocking the server: the work runs on a worker thread when the pool is
 * available, and on the calling thread otherwise. Results are cached either way.
 */
export async function compileSolidityProjectAsync(
  files: ProjectFile[]
): Promise<SolcCompilationOutput> {
  const fileMap = toFileMap(files);
  const key = projectKey(fileMap);
  const cached = readCache(key);
  if (cached) return cached;

  let pending = inFlight.get(key);
  if (!pending) {
    pending = (async () => {
      const input = buildSolcInput(fileMap);
      const raw = (await compileInPool(input, fileMap)) ?? compileOnThisThread(input, fileMap);
      const output = parseSolcOutput(raw, fileMap);
      writeCache(key, output);
      return output;
    })().finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return structuredClone(await pending);
}

function buildSolcInput(fileMap: Map<string, string>): string {
  // Inject Foundry-compatible stdlib shims if not overridden
  if (!fileMap.has("forge-std/Vm.sol")) {
    fileMap.set("forge-std/Vm.sol", FORGE_STD_VM_SOL);
  }
  if (!fileMap.has("forge-std/Test.sol")) {
    fileMap.set("forge-std/Test.sol", FORGE_STD_TEST_SOL);
  }

  const sources: Record<string, { content: string }> = {};
  for (const [filePath, content] of fileMap.entries()) {
    // Compile all user sources; forge-std is resolved on demand or included
    if (!filePath.startsWith("forge-std/")) {
      sources[filePath] = { content };
    }
  }

  return JSON.stringify({
    language: "Solidity",
    sources,
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "paris",
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"],
        },
      },
    },
  });
}

function compileOnThisThread(input: string, fileMap: Map<string, string>): string {
  return solc.compile(input, {
    import: (importPath: string) => resolveProjectImport(fileMap, importPath),
  });
}

function parseSolcOutput(rawOutput: string, fileMap: Map<string, string>): SolcCompilationOutput {
  const parsed = JSON.parse(rawOutput) as {
    errors?: SolcRawError[];
    contracts?: Record<
      string,
      Record<
        string,
        {
          abi: unknown[];
          evm?: {
            bytecode?: { object?: string };
            deployedBytecode?: { object?: string };
          };
        }
      >
    >;
  };

  const diagnostics: CompilerDiagnostic[] = [];
  let hasError = false;

  for (const err of parsed.errors ?? []) {
    if (err.severity === "error") {
      hasError = true;
    }
    const file = err.sourceLocation?.file ?? "unknown";
    const srcContent = fileMap.get(file);
    const loc =
      srcContent && err.sourceLocation && err.sourceLocation.start >= 0
        ? computeLineCol(srcContent, err.sourceLocation.start)
        : undefined;

    diagnostics.push({
      severity: err.severity,
      file,
      line: loc?.line,
      column: loc?.column,
      code: err.errorCode,
      message: err.formattedMessage || err.message,
    });
  }

  const contracts: CompiledContractArtifact[] = [];
  if (!hasError && parsed.contracts) {
    for (const [sourcePath, contractMap] of Object.entries(parsed.contracts)) {
      if (sourcePath.startsWith("forge-std/")) continue;
      for (const [contractName, artifact] of Object.entries(contractMap)) {
        const bytecode = artifact.evm?.bytecode?.object ?? "";
        const deployedBytecode = artifact.evm?.deployedBytecode?.object ?? "";
        if (!bytecode) continue; // skip interfaces and abstract contracts
        contracts.push({
          sourcePath,
          contractName,
          abi: artifact.abi ?? [],
          bytecode,
          deployedBytecode,
        });
      }
    }
  }

  return {
    compiled: !hasError,
    compilerVersion: typeof solc.version === "function" ? solc.version() : "0.8.28",
    diagnostics,
    contracts,
  };
}
