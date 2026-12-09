import { assertEq } from "near-sdk-js";
import { ArraySum } from "../../src/ArraySum";

export function testHiddenSingleAndLarge(): void {
  const c = new ArraySum();
  assertEq(c.sum([42]), 42);
  assertEq(c.sum([1000000, 2000000, 3000000, 4000000]), 10000000);
}

export function testHiddenZerosAndRepeats(): void {
  const c = new ArraySum();
  assertEq(c.sum([0, 0, 7, 7, 0]), 14);
}
