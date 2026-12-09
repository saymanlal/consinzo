import { assertEq } from "near-sdk-js";
import { IntegerSqrt } from "../../src/IntegerSqrt";

export function testHiddenSmallValues(): void {
  const c = new IntegerSqrt();
  assertEq(c.sqrt(1), 1);
  assertEq(c.sqrt(2), 1);
  assertEq(c.sqrt(3), 1);
  assertEq(c.sqrt(4), 2);
  assertEq(c.sqrt(8), 2);
}

export function testHiddenJustBelowAndLarge(): void {
  const c = new IntegerSqrt();
  assertEq(c.sqrt(99), 9);
  assertEq(c.sqrt(100), 10);
  assertEq(c.sqrt(1000000), 1000);
  assertEq(c.sqrt(999999), 999);
}
