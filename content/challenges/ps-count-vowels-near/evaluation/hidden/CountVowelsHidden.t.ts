import { assertEq } from "near-sdk-js";
import { CountVowels } from "../../src/CountVowels";

export function testHiddenUppercaseAndMixed(): void {
  const c = new CountVowels();
  assertEq(c.countVowels("AEIOU"), 5);
  assertEq(c.countVowels("Smart Contract"), 3);
}

export function testHiddenEmptyAndOnlyVowels(): void {
  const c = new CountVowels();
  assertEq(c.countVowels(""), 0);
  assertEq(c.countVowels("aeiouAEIOU"), 10);
  assertEq(c.countVowels("bcdfg 123"), 0);
}
