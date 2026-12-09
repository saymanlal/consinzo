import { assertEq } from "near-sdk-js";
import { PowerOfTwo } from "../src/PowerOfTwo";

export function testPowers(): void {
  const c = new PowerOfTwo();
  assertEq(c.isPowerOfTwo(1), true);
  assertEq(c.isPowerOfTwo(8), true);
}

export function testNotPowers(): void {
  const c = new PowerOfTwo();
  assertEq(c.isPowerOfTwo(6), false);
  assertEq(c.isPowerOfTwo(0), false);
}
