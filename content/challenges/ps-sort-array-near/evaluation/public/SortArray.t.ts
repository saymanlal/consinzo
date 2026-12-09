import { assertEq } from "near-sdk-js";
import { SortArray } from "../src/SortArray";

export function testSortsThree(): void {
  const c = new SortArray();
  assertEq(c.sort([3, 1, 2]).join(","), "1,2,3");
}

export function testKeepsRepeats(): void {
  const c = new SortArray();
  assertEq(c.sort([2, 2, 1]).join(","), "1,2,2");
}
