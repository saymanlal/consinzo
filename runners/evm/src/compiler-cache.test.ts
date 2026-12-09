import { describe, expect, it } from "vitest";
import { compileSolidityProject } from "./compiler";

const source = (value: number) => `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Box { function get() external pure returns (uint256) { return ${value}; } }`;

describe("compileSolidityProject cache", () => {
  it("returns the same artifacts for identical sources, much faster the second time", () => {
    const files = [{ path: "src/Box.sol", content: source(1) }];
    const t0 = performance.now();
    const first = compileSolidityProject(files);
    const t1 = performance.now();
    const second = compileSolidityProject(files);
    const t2 = performance.now();

    expect(first.compiled).toBe(true);
    expect(second).toEqual(first);
    expect(t2 - t1).toBeLessThan((t1 - t0) / 2);
  });

  it("never reuses a result when any file content or path differs", () => {
    const a = compileSolidityProject([{ path: "src/Box.sol", content: source(1) }]);
    const b = compileSolidityProject([{ path: "src/Box.sol", content: source(2) }]);
    const c = compileSolidityProject([{ path: "src/Other.sol", content: source(1) }]);
    expect(b.contracts[0]!.bytecode).not.toBe(a.contracts[0]!.bytecode);
    expect(c.contracts[0]!.sourcePath).toBe("src/Other.sol");
  });

  it("keeps compile errors per source, and a caller cannot corrupt the cached copy", () => {
    const broken = [{ path: "src/Box.sol", content: "contract Box { this is not solidity }" }];
    expect(compileSolidityProject(broken).compiled).toBe(false);
    expect(compileSolidityProject(broken).diagnostics.length).toBeGreaterThan(0);

    const files = [{ path: "src/Box.sol", content: source(3) }];
    const first = compileSolidityProject(files);
    first.contracts.length = 0;
    first.compiled = false;
    const again = compileSolidityProject(files);
    expect(again.compiled).toBe(true);
    expect(again.contracts.length).toBe(1);
  });

  it("stays correct after more projects than the cache holds", () => {
    for (let i = 100; i < 200; i++) {
      compileSolidityProject([{ path: "src/Box.sol", content: source(i) }]);
    }
    const evicted = compileSolidityProject([{ path: "src/Box.sol", content: source(100) }]);
    expect(evicted.compiled).toBe(true);
    expect(evicted.contracts[0]!.contractName).toBe("Box");
  });
});
