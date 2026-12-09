import { assertEq } from "near-sdk-js";
import { ContainsDuplicate } from "../src/ContainsDuplicate";

export function testHasDuplicate(): void {
  const c = new ContainsDuplicate();
  assertEq(c.hasDuplicate([1, 2, 3, 1]), true);
}

export function testAllDifferent(): void {
  const c = new ContainsDuplicate();
  assertEq(c.hasDuplicate([1, 2, 3]), false);
}
