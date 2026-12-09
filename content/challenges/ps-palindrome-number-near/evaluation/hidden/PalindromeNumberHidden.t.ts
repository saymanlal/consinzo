import { assertEq } from "near-sdk-js";
import { PalindromeNumber } from "../../src/PalindromeNumber";

export function testHiddenSingleDigitAndZero(): void {
  const c = new PalindromeNumber();
  assertEq(c.isPalindrome(0), true);
  assertEq(c.isPalindrome(7), true);
}

export function testHiddenTrailingZeroAndEvenLength(): void {
  const c = new PalindromeNumber();
  assertEq(c.isPalindrome(10), false);
  assertEq(c.isPalindrome(1221), true);
  assertEq(c.isPalindrome(1231), false);
  assertEq(c.isPalindrome(1234321), true);
}
