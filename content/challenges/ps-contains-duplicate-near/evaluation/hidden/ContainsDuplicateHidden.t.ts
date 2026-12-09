import { assertEq } from "near-sdk-js";
import { ContainsDuplicate } from "../../src/ContainsDuplicate";

export function testHiddenAdjacentAndLastPair(): void {
  const c = new ContainsDuplicate();
  assertEq(c.hasDuplicate([5, 5]), true);
  assertEq(c.hasDuplicate([9, 8, 7, 6, 6]), true);
}

export function testHiddenEmptySingleAndZeros(): void {
  const c = new ContainsDuplicate();
  assertEq(c.hasDuplicate([]), false);
  assertEq(c.hasDuplicate([4]), false);
  assertEq(c.hasDuplicate([0, 1, 0]), true);
  assertEq(c.hasDuplicate([10, 20, 30, 40, 50]), false);
}
