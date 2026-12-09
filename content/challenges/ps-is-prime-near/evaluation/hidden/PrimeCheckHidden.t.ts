import { assertEq } from "near-sdk-js";
import { PrimeCheck } from "../../src/PrimeCheck";

export function testHiddenZeroAndSquares(): void {
  const c = new PrimeCheck();
  assertEq(c.isPrime(0), false);
  assertEq(c.isPrime(4), false);
  assertEq(c.isPrime(49), false);
  assertEq(c.isPrime(121), false);
}

export function testHiddenLargerPrimes(): void {
  const c = new PrimeCheck();
  assertEq(c.isPrime(3), true);
  assertEq(c.isPrime(97), true);
  assertEq(c.isPrime(7919), true);
  assertEq(c.isPrime(7917), false);
}
