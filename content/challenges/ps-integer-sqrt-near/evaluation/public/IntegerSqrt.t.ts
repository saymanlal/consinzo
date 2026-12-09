import { assertEq } from "near-sdk-js";
import { IntegerSqrt } from "../src/IntegerSqrt";

export function testPerfectSquares(): void {
  const c = new IntegerSqrt();
  assertEq(c.sqrt(16), 4);
  assertEq(c.sqrt(81), 9);
}

export function testRoundsDown(): void {
  const c = new IntegerSqrt();
  assertEq(c.sqrt(17), 4);
  assertEq(c.sqrt(0), 0);
}
