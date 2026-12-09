import { assertEq } from "near-sdk-js";
import { PrimeCheck } from "../src/PrimeCheck";

export function testSmallPrimes(): void {
  const c = new PrimeCheck();
  assertEq(c.isPrime(2), true);
  assertEq(c.isPrime(7), true);
}

export function testNotPrime(): void {
  const c = new PrimeCheck();
  assertEq(c.isPrime(9), false);
  assertEq(c.isPrime(1), false);
}
