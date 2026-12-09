import { assertEq } from "near-sdk-js";
import { ArraySum } from "../src/ArraySum";

export function testSumsThreeNumbers(): void {
  const c = new ArraySum();
  assertEq(c.sum([1, 2, 3]), 6);
}

export function testEmptyArrayIsZero(): void {
  const c = new ArraySum();
  assertEq(c.sum([]), 0);
}
