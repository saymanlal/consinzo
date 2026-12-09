import { assertEq } from "near-sdk-js";
import { BinarySearch } from "../../src/BinarySearch";

export function testHiddenFirstAndLast(): void {
  const c = new BinarySearch();
  assertEq(c.search([2, 4, 6, 8, 10], 2), 0);
  assertEq(c.search([2, 4, 6, 8, 10], 10), 4);
}

export function testHiddenOutOfRangeAndEmpty(): void {
  const c = new BinarySearch();
  assertEq(c.search([2, 4, 6, 8, 10], 1), -1);
  assertEq(c.search([2, 4, 6, 8, 10], 11), -1);
  assertEq(c.search([], 3), -1);
}

export function testHiddenSingleElement(): void {
  const c = new BinarySearch();
  assertEq(c.search([9], 9), 0);
  assertEq(c.search([9], 8), -1);
}
