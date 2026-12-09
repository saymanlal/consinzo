import { assertEq } from "near-sdk-js";
import { MissingNumber } from "../../src/MissingNumber";

export function testHiddenMissingZero(): void {
  const c = new MissingNumber();
  assertEq(c.missingNumber([1, 2, 3]), 0);
  assertEq(c.missingNumber([1]), 0);
}

export function testHiddenLongerAndEmpty(): void {
  const c = new MissingNumber();
  assertEq(c.missingNumber([9, 6, 4, 2, 3, 5, 7, 0, 1]), 8);
  assertEq(c.missingNumber([]), 0);
  assertEq(c.missingNumber([0]), 1);
}
