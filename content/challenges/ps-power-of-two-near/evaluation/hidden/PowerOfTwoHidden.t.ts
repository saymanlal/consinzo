import { assertEq } from "near-sdk-js";
import { PowerOfTwo } from "../../src/PowerOfTwo";

export function testHiddenLargePower(): void {
  const c = new PowerOfTwo();
  assertEq(c.isPowerOfTwo(1024), true);
  assertEq(c.isPowerOfTwo(2 ** 40), true);
}

export function testHiddenNeighbours(): void {
  const c = new PowerOfTwo();
  assertEq(c.isPowerOfTwo(3), false);
  assertEq(c.isPowerOfTwo(1023), false);
  assertEq(c.isPowerOfTwo(1025), false);
  assertEq(c.isPowerOfTwo(12), false);
}
