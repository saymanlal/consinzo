import { describe, expect, it } from "vitest";
import { NearRunner } from "./index";

describe("@consinzo/runner-near", () => {
  const runner = new NearRunner();

  it("compiles and executes NEAR TypeScript contracts in an isolated VM context", async () => {
    const report = await runner.runTests([
      {
        path: "src/Counter.ts",
        content: `import { near } from "near-sdk-js";
export class Counter {
  public count = 0;
  public lastCaller = "";
  inc(): void {
    this.count += 1;
    this.lastCaller = near.predecessorAccountId();
  }
}`,
      },
      {
        path: "test/Counter.t.ts",
        content: `import { near, assertEq } from "near-sdk-js";
import { Counter } from "../src/Counter";
export function testIncrementTracksCaller(): void {
  const c = new Counter();
  near._setContext({ predecessorAccountId: "bob.testnet" });
  c.inc();
  assertEq(c.count, 1);
  assertEq(c.lastCaller, "bob.testnet");
}`,
      },
    ]);

    expect(report.compiled).toBe(true);
    expect(report.status).toBe("passed");
    expect(report.publicTests).toHaveLength(1);
    expect(report.publicTests[0]?.passed).toBe(true);
  });

  it("reports TypeScript compiler diagnostics on type errors", async () => {
    const report = await runner.runTests([
      {
        path: "src/Broken.ts",
        content: `export function bad(x: number): number { return "nope"; }`,
      },
    ]);

    expect(report.compiled).toBe(false);
    expect(report.status).toBe("compilation_error");
    expect(report.diagnostics[0]?.severity).toBe("error");
  });
});

describe("NEAR runner: code that fails while loading", () => {
  const runner = new NearRunner();
  const testFile = {
    path: "test/Box.t.ts",
    content: `import { assertEq } from "near-sdk-js";
import { Box } from "../src/Box";
export function testValue(): void { assertEq(new Box().value(), 1); }`,
  };
  const cases: Array<[string, string]> = [
    ["a missing import", `import { nope } from "./Nope";\nexport class Box { value(): number { return nope; } }`],
    ["an error thrown at the top of the file", `throw new Error("boom");\nexport class Box { value(): number { return 1; } }`],
    ["an endless loop at the top of the file", `while (true) {}\nexport class Box { value(): number { return 1; } }`],
  ];
  for (const [label, content] of cases) {
    it(`reports ${label} as a failed test instead of throwing`, async () => {
      const report = await runner.runTests([{ path: "src/Box.ts", content }, testFile], {
        timeoutMs: 500,
        includeHiddenFiles: [{ path: "evaluation/hidden/BoxHidden.t.ts", content: testFile.content.replace("../src", "../../src") }],
      });
      expect(report.status).not.toBe("passed");
      if (report.compiled) {
        expect(report.publicTests.some((t) => !t.passed)).toBe(true);
        expect(report.hiddenTestsSummary?.failed).toBeGreaterThan(0);
      }
    });
  }
});

describe("NEAR runner: endless loop inside a method", () => {
  it("stops the test at the time limit and reports it as failed", async () => {
    const started = Date.now();
    const report = await new NearRunner().runTests(
      [
        { path: "src/Spin.ts", content: `export class Spin { go(): number { while (true) {} } ok(): number { return 1; } }` },
        {
          path: "test/Spin.t.ts",
          content: `import { assertEq } from "near-sdk-js";
import { Spin } from "../src/Spin";
export function testLoops(): void { assertEq(new Spin().go(), 1); }
export function testStillRuns(): void { assertEq(new Spin().ok(), 1); }`,
        },
      ],
      { timeoutMs: 300 }
    );
    expect(Date.now() - started).toBeLessThan(5000);
    const byName = Object.fromEntries(report.publicTests.map((t) => [t.name, t.passed]));
    expect(byName.testLoops).toBe(false);
    expect(byName.testStillRuns).toBe(true);
    expect(report.status).toBe("failed");
  });
});
