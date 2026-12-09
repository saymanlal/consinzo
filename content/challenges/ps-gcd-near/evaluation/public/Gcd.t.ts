import { assertEq } from "near-sdk-js";
import { Gcd } from "../src/Gcd";

export function testCommonDivisor(): void {
  const c = new Gcd();
  assertEq(c.gcd(12, 18), 6);
}

export function testWithZero(): void {
  const c = new Gcd();
  assertEq(c.gcd(7, 0), 7);
}
