import { assertEq } from "near-sdk-js";
import { SortArray } from "../../src/SortArray";

export function testHiddenReversedInput(): void {
  const c = new SortArray();
  assertEq(c.sort([9, 7, 5, 3, 1]).join(","), "1,3,5,7,9");
}

export function testHiddenAlreadySortedAndEmpty(): void {
  const c = new SortArray();
  assertEq(c.sort([1, 2, 3, 4]).join(","), "1,2,3,4");
  assertEq(c.sort([]).length, 0);
}

export function testHiddenNumericNotTextOrder(): void {
  const c = new SortArray();
  assertEq(c.sort([10, 9, 100, 2]).join(","), "2,9,10,100");
  assertEq(c.sort([4, 0, 4, 100, 2, 0]).join(","), "0,0,2,4,4,100");
}
