import { assertEq } from "near-sdk-js";
import { Factorial } from "../src/Factorial";

export function testSmallValues(): void {
  const c = new Factorial();
  assertEq(c.factorial(5), 120);
  assertEq(c.factorial(3), 6);
}

export function testZeroIsOne(): void {
  const c = new Factorial();
  assertEq(c.factorial(0), 1);
}
