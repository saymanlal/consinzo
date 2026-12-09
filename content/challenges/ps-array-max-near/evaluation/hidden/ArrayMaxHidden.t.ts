import { assertEq } from "near-sdk-js";
import { ArrayMax } from "../../src/ArrayMax";

export function testHiddenLargestFirstAndLast(): void {
  const c = new ArrayMax();
  assertEq(c.max([50, 4, 3]), 50);
  assertEq(c.max([1, 2, 99]), 99);
}

export function testHiddenAllEqualAndSingle(): void {
  const c = new ArrayMax();
  assertEq(c.max([7, 7, 7]), 7);
  assertEq(c.max([0]), 0);
}
