import { assertEq } from "near-sdk-js";
import { Gcd } from "../../src/Gcd";

export function testHiddenCoprimeAndEqual(): void {
  const c = new Gcd();
  assertEq(c.gcd(17, 5), 1);
  assertEq(c.gcd(9, 9), 9);
}

export function testHiddenOrderAndZeroFirst(): void {
  const c = new Gcd();
  assertEq(c.gcd(18, 12), 6);
  assertEq(c.gcd(0, 5), 5);
  assertEq(c.gcd(1071, 462), 21);
}
