import vm from "node:vm";
import ts from "typescript";
import type {
  CompilerDiagnostic,
  EcosystemRunner,
  ExecutionReport,
  PublicTestResult,
} from "@consinzo/execution-sdk";
import { sanitizeLogs } from "@consinzo/runner-common";
import type { ExecutionMode, ProjectFile } from "@consinzo/shared";

/** Rust (Solana, Soroban, CosmWasm), Move, Cairo, Aiken, Algorand Python and JsLIGO. */
const SUPPORTED_CONTRACT_EXTS = [".rs", ".move", ".cairo", ".ak", ".py", ".jsligo"] as const;

const CONTRACT_TEST_SHIM_TS = `
export function assert(cond: boolean, msg?: string): void {
  if (!cond) throw new Error(msg ?? "Assertion failed");
}
export function assertEq<T>(a: T, b: T, msg?: string): void {
  if (a !== b) {
    throw new Error(msg ?? \`Expected \${String(a)} to equal \${String(b)}\`);
  }
}
export function assertContains(haystack: string, needle: string, msg?: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(msg ?? \`Expected contract source to contain "\${needle}"\`);
  }
}
export function assertRegex(haystack: string, pattern: RegExp, msg?: string): void {
  if (!pattern.test(haystack)) {
    throw new Error(msg ?? \`Expected contract source to match \${String(pattern)}\`);
  }
}
export function stripComments(code: string): string {
  return code
    .replace(/\\/\\*[\\s\\S]*?\\*\\//g, "")
    .replace(/\\/\\/[^\\n]*/g, "");
}
export interface ContractWorkspace {
  readSource(path: string): string;
  allSourceCode(): string;
  listSourcePaths(): string[];
}
`;

function checkDelimiterBalance(filePath: string, content: string): CompilerDiagnostic[] {
  const diagnostics: CompilerDiagnostic[] = [];
  const stack: Array<{ ch: string; line: number; col: number }> = [];
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]" };
  const closingToOpen: Record<string, string> = { ")": "(", "}": "{", "]": "[" };

  // Python writes comments with # and also quotes strings with '.
  const isPython = filePath.endsWith(".py");
  let quote = '"';

  let line = 1;
  let col = 0;
  let inLineComment = false;
  let inBlockComment = false;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i]!;
    const next = content[i + 1];

    if (ch === "\n") {
      line++;
      col = 0;
      inLineComment = false;
      escaped = false;
      continue;
    }
    col++;

    if (inLineComment) continue;
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
        col++;
      }
      continue;
    }
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === quote) {
        inString = false;
      }
      continue;
    }

    if (isPython && ch === "#") {
      inLineComment = true;
      continue;
    }
    if (isPython && ch === "'") {
      inString = true;
      quote = "'";
      continue;
    }

    if (!isPython && ch === "/" && next === "/") {
      inLineComment = true;
      i++;
      col++;
      continue;
    }
    if (!isPython && ch === "/" && next === "*") {
      inBlockComment = true;
      i++;
      col++;
      continue;
    }
    if (ch === '"') {
      inString = true;
      quote = '"';
      continue;
    }

    if (pairs[ch]) {
      stack.push({ ch, line, col });
    } else if (closingToOpen[ch]) {
      const top = stack.pop();
      if (!top || top.ch !== closingToOpen[ch]) {
        diagnostics.push({
          severity: "error",
          file: filePath,
          line,
          column: col,
          code: "SYNTAX_DELIMITER",
          message: `Unexpected closing '${ch}'`,
        });
      }
    }
  }

  for (const unclosed of stack) {
    diagnostics.push({
      severity: "error",
      file: filePath,
      line: unclosed.line,
      column: unclosed.col,
      code: "SYNTAX_UNCLOSED",
      message: `Unclosed '${unclosed.ch}'`,
    });
  }

  if (content.trim().length === 0) {
    diagnostics.push({
      severity: "error",
      file: filePath,
      line: 1,
      column: 1,
      code: "EMPTY_FILE",
      message: "Contract source file cannot be empty.",
    });
  }

  return diagnostics;
}

function compileMultiEcosystemProject(files: ProjectFile[], ecosystemId: string) {
  const diagnostics: CompilerDiagnostic[] = [];
  const sourceFiles = new Map<string, string>();
  const testFiles = new Map<string, string>();

  for (const f of files) {
    const norm = f.path.replaceAll("\\", "/").replace(/^\.\//, "");
    if (SUPPORTED_CONTRACT_EXTS.some((ext) => norm.endsWith(ext))) {
      sourceFiles.set(norm, f.content);
      diagnostics.push(...checkDelimiterBalance(norm, f.content));
    } else if (norm.endsWith(".ts") || norm.endsWith(".js")) {
      testFiles.set(norm, f.content);
    }
  }

  const transpiledTests = new Map<string, string>();
  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    types: [],
  };

  const shimOut = ts.transpileModule(CONTRACT_TEST_SHIM_TS, { compilerOptions });
  transpiledTests.set("@consinzo/contract-test", shimOut.outputText);

  for (const [filePath, source] of testFiles.entries()) {
    const out = ts.transpileModule(source, { compilerOptions });
    transpiledTests.set(filePath, out.outputText);
  }

  const hasError = diagnostics.some((d) => d.severity === "error");
  return {
    compiled: !hasError,
    compilerVersion: `${ecosystemId}-contract-sim@0.1.0`,
    diagnostics,
    sourceFiles,
    transpiledTests,
  };
}

function executeContractTestSuite(
  sourceFiles: Map<string, string>,
  transpiledTests: Map<string, string>,
  testFilePrefix: string,
  timeoutMs: number
): PublicTestResult[] {
  const results: PublicTestResult[] = [];
  const moduleCache = new Map<string, { exports: Record<string, unknown> }>();

  const workspace = {
    readSource(path: string): string {
      const norm = path.replaceAll("\\", "/").replace(/^\.\//, "");
      const direct = sourceFiles.get(norm);
      if (direct !== undefined) return direct;
      for (const [k, v] of sourceFiles.entries()) {
        if (k.endsWith(`/${norm}`) || k === `src/${norm}`) return v;
      }
      throw new Error(`Source file not found: ${path}`);
    },
    allSourceCode(): string {
      return Array.from(sourceFiles.values()).join("\n\n");
    },
    listSourcePaths(): string[] {
      return Array.from(sourceFiles.keys()).sort();
    },
  };

  const loadModule = (modulePath: string): Record<string, unknown> => {
    if (moduleCache.has(modulePath)) return moduleCache.get(modulePath)!.exports;
    const code = transpiledTests.get(modulePath);
    if (!code) throw new Error(`Test module not found: ${modulePath}`);

    const mod = { exports: {} as Record<string, unknown> };
    moduleCache.set(modulePath, mod);

    const sandbox = {
      exports: mod.exports,
      module: mod,
      require: (reqPath: string) => loadModule(reqPath),
      BigInt,
      Map,
      Set,
      RegExp,
      Error,
      JSON,
      Math,
      Object,
      Array,
      String,
      Number,
      Boolean,
    };

    const script = new vm.Script(code, { filename: modulePath });
    script.runInNewContext(sandbox, { timeout: timeoutMs });
    return mod.exports;
  };

  for (const filePath of transpiledTests.keys()) {
    if (!filePath.startsWith(testFilePrefix)) continue;
    const testExports = loadModule(filePath);
    const contractName = filePath.split("/").pop()?.replace(/\.(t\.)?(ts|js)$/, "") ?? "ContractTest";

    for (const [fnName, fn] of Object.entries(testExports)) {
      if (!fnName.startsWith("test") || typeof fn !== "function") continue;
      const started = Date.now();
      try {
        (fn as (ws: typeof workspace) => void)(workspace);
        results.push({
          name: fnName,
          contract: contractName,
          passed: true,
          durationMs: Date.now() - started,
        });
      } catch (err) {
        results.push({
          name: fnName,
          contract: contractName,
          passed: false,
          durationMs: Date.now() - started,
          reason: (err as Error).message,
        });
      }
    }
  }

  return results;
}

export class ContractSimRunner implements EcosystemRunner {
  public readonly ecosystemId: string;
  public readonly supportedModes: ExecutionMode[] = ["local-cli"];

  constructor(ecosystemId: string) {
    this.ecosystemId = ecosystemId;
  }

  async compile(files: ProjectFile[]) {
    const res = compileMultiEcosystemProject(files, this.ecosystemId);
    return {
      compiled: res.compiled,
      compilerVersion: res.compilerVersion,
      diagnostics: res.diagnostics,
    };
  }

  async runTests(
    files: ProjectFile[],
    options: {
      timeoutMs?: number;
      includeHiddenFiles?: ProjectFile[];
      mode?: ExecutionMode;
    } = {}
  ): Promise<ExecutionReport> {
    const started = Date.now();
    const timeoutMs = options.timeoutMs ?? 10_000;
    const mode = options.mode ?? "local-cli";
    const rawLogs: string[] = [];

    const publicComp = compileMultiEcosystemProject(files, this.ecosystemId);
    rawLogs.push(
      `[${this.ecosystemId} ${publicComp.compilerVersion}] compiled=${publicComp.compiled} diagnostics=${publicComp.diagnostics.length}`
    );

    if (!publicComp.compiled) {
      for (const d of publicComp.diagnostics) {
        rawLogs.push(`[${d.severity}] ${d.file}:${d.line ?? 0}: ${d.message}`);
      }
      const sanitized = sanitizeLogs(rawLogs);
      return {
        status: "compilation_error",
        mode,
        runnerName: `${this.ecosystemId}-contract-sim`,
        compilerVersion: publicComp.compilerVersion,
        compiled: false,
        diagnostics: publicComp.diagnostics,
        publicTests: [],
        totalDurationMs: Date.now() - started,
        sanitizedLogs: sanitized.logs,
        truncatedLogs: sanitized.truncated,
      };
    }

    const publicTests = executeContractTestSuite(
      publicComp.sourceFiles,
      publicComp.transpiledTests,
      "test/",
      timeoutMs
    );
    for (const t of publicTests) {
      rawLogs.push(
        `[${t.passed ? "PASS" : "FAIL"}] ${t.contract}.${t.name}() (${t.durationMs}ms)${
          t.reason ? ` — ${t.reason}` : ""
        }`
      );
    }

    let hiddenSummary: ExecutionReport["hiddenTestsSummary"] = {
      evaluated: false,
      total: 0,
      passed: 0,
      failed: 0,
      notice: "No hidden tests supplied for this run.",
    };
    let allHiddenPassed = true;

    if (options.includeHiddenFiles && options.includeHiddenFiles.length > 0) {
      const userSrcOnly = files.filter((f) => !f.path.startsWith("test/"));
      const hiddenComp = compileMultiEcosystemProject(
        [...userSrcOnly, ...options.includeHiddenFiles],
        this.ecosystemId
      );
      const hiddenResults = executeContractTestSuite(
        hiddenComp.sourceFiles,
        hiddenComp.transpiledTests,
        "evaluation/",
        timeoutMs
      );
      const hPassed = hiddenResults.filter((r) => r.passed).length;
      const hTotal = hiddenResults.length;
      allHiddenPassed = hTotal > 0 && hPassed === hTotal;
      hiddenSummary = {
        evaluated: true,
        total: hTotal,
        passed: hPassed,
        failed: hTotal - hPassed,
        notice: "Hidden invariant suite evaluated server-side.",
      };
      rawLogs.push(`[hidden-eval] ${hPassed}/${hTotal} hidden assertions passed.`);
    }

    const allPublicPassed = publicTests.length > 0 && publicTests.every((t) => t.passed);
    const sanitized = sanitizeLogs(rawLogs);

    return {
      status: allPublicPassed && allHiddenPassed ? "passed" : "failed",
      mode,
      runnerName: `${this.ecosystemId}-contract-sim`,
      compilerVersion: publicComp.compilerVersion,
      compiled: true,
      diagnostics: publicComp.diagnostics,
      publicTests,
      hiddenTestsSummary: hiddenSummary,
      totalDurationMs: Date.now() - started,
      sanitizedLogs: sanitized.logs,
      truncatedLogs: sanitized.truncated,
    };
  }
}
