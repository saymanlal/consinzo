import { assertEq } from "near-sdk-js";
import { Factorial } from "../../src/Factorial";

export function testHiddenOneAndTen(): void {
  const c = new Factorial();
  assertEq(c.factorial(1), 1);
  assertEq(c.factorial(10), 3628800);
}

export function testHiddenLarge(): void {
  const c = new Factorial();
  assertEq(c.factorial(15), 1307674368000);
}
