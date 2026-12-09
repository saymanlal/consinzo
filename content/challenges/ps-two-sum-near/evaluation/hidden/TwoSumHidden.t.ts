import { assertEq, assertThrows } from "near-sdk-js";
import { TwoSum } from "../../src/TwoSum";

export function testHiddenPairAtEnd(): void {
  const c = new TwoSum();
  assertEq(c.twoSum([3, 2, 4], 6).join(","), "1,2");
}

export function testHiddenSameValueTwice(): void {
  const c = new TwoSum();
  assertEq(c.twoSum([3, 3], 6).join(","), "0,1");
}

export function testHiddenElementNotUsedTwice(): void {
  const c = new TwoSum();
  assertThrows(() => c.twoSum([5, 1, 8], 10), "NoSolution");
  assertThrows(() => c.twoSum([], 0), "NoSolution");
}
