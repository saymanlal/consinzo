import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { compilePoolStats, shutdownCompilePool } from "./compile-pool";
import { compileSolidityProject, compileSolidityProjectAsync } from "./compiler";

const source = (n: number, extra = "") => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Pooled { function v() external pure returns (uint256) { return ${n}; } ${extra} }`;

describe("compile worker pool", () => {
  beforeAll(() => {
    process.env.CONSINZO_COMPILE_WORKERS = "2";
  });
  afterAll(async () => {
    delete process.env.CONSINZO_COMPILE_WORKERS;
    await shutdownCompilePool();
  });

  it("gives the same result as compiling on the main thread", async () => {
    const viaPool = await compileSolidityProjectAsync([{ path: "src/Pooled.sol", content: source(7001) }]);
    expect(compilePoolStats().workers ?? 0).toBeGreaterThan(0);
    const direct = compileSolidityProject([{ path: "src/Pooled.sol", content: source(7001, "/* x */") }]);
    expect(viaPool.compiled).toBe(true);
    expect(viaPool.contracts[0]!.contractName).toBe("Pooled");
    expect(viaPool.contracts[0]!.abi).toEqual(direct.contracts[0]!.abi);
    expect(viaPool.compilerVersion).toBe(direct.compilerVersion);
  });

  it("resolves test imports and the forge-std shim inside the worker", async () => {
    const out = await compileSolidityProjectAsync([
      { path: "src/Pooled.sol", content: source(7002) },
      {
        path: "test/Pooled.t.sol",
        content: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/Pooled.sol";
contract PooledTest is Test { function testV() public { assertEq(new Pooled().v(), 7002); } }`,
      },
    ]);
    expect(out.compiled).toBe(true);
    expect(out.contracts.map((c) => c.contractName).sort()).toEqual(["Pooled", "PooledTest"]);
  });

  it("reports compile errors with their position", async () => {
    const out = await compileSolidityProjectAsync([
      { path: "src/Pooled.sol", content: source(7003).replace("return 7003;", "return oops;") },
    ]);
    expect(out.compiled).toBe(false);
    expect(out.diagnostics.some((d) => d.severity === "error" && d.line !== undefined)).toBe(true);
  });

  it("handles many different projects at once and shares identical ones", async () => {
    const jobs = Array.from({ length: 12 }, (_, i) =>
      compileSolidityProjectAsync([{ path: "src/Pooled.sol", content: source(7100 + (i % 6)) }])
    );
    const results = await Promise.all(jobs);
    expect(results.every((r) => r.compiled)).toBe(true);
    expect(results[0]!.contracts[0]!.bytecode).toBe(results[6]!.contracts[0]!.bytecode);
    expect(results[0]!.contracts[0]!.bytecode).not.toBe(results[1]!.contracts[0]!.bytecode);
    expect(compilePoolStats().workers ?? 0).toBeLessThanOrEqual(2);
  });

  it("still compiles when the workers have been stopped mid-flight", async () => {
    const pending = compileSolidityProjectAsync([{ path: "src/Pooled.sol", content: source(7200) }]);
    await shutdownCompilePool();
    expect((await pending).compiled).toBe(true);
    const again = await compileSolidityProjectAsync([{ path: "src/Pooled.sol", content: source(7201) }]);
    expect(again.compiled).toBe(true);
  });

  it("compiles on the main thread when the pool is turned off", async () => {
    await shutdownCompilePool();
    process.env.CONSINZO_COMPILE_WORKERS = "0";
    const out = await compileSolidityProjectAsync([{ path: "src/Pooled.sol", content: source(7300) }]);
    expect(out.compiled).toBe(true);
    expect(compilePoolStats().enabled).toBe(false);
    process.env.CONSINZO_COMPILE_WORKERS = "2";
  });
});
