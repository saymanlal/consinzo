import { assertEq } from "near-sdk-js";
import { ReverseString } from "../../src/ReverseString";

export function testHiddenSingleAndPalindrome(): void {
  const c = new ReverseString();
  assertEq(c.reverse("x"), "x");
  assertEq(c.reverse("level"), "level");
}

export function testHiddenSentence(): void {
  const c = new ReverseString();
  assertEq(c.reverse("hello world"), "dlrow olleh");
  assertEq(c.reverse("Web3 2026"), "6202 3beW");
}
