import { assertEq, assertThrows } from "near-sdk-js";
import { TwoSum } from "../src/TwoSum";

export function testFindsPair(): void {
  const c = new TwoSum();
  assertEq(c.twoSum([2, 7, 11, 15], 9).join(","), "0,1");
}

export function testNoPairThrows(): void {
  const c = new TwoSum();
  assertThrows(() => c.twoSum([1, 2], 10), "NoSolution");
}
