import { assertEq } from "near-sdk-js";
import { BinarySearch } from "../src/BinarySearch";

export function testFindsMiddle(): void {
  const c = new BinarySearch();
  assertEq(c.search([1, 3, 5, 7], 5), 2);
}

export function testMissingIsMinusOne(): void {
  const c = new BinarySearch();
  assertEq(c.search([1, 3, 5, 7], 4), -1);
}
