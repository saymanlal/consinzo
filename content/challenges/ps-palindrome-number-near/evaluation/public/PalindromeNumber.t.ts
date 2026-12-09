import { assertEq } from "near-sdk-js";
import { PalindromeNumber } from "../src/PalindromeNumber";

export function testPalindrome(): void {
  const c = new PalindromeNumber();
  assertEq(c.isPalindrome(121), true);
}

export function testNotPalindrome(): void {
  const c = new PalindromeNumber();
  assertEq(c.isPalindrome(123), false);
}
