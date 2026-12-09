import { assertEq } from "near-sdk-js";
import { Anagram } from "../../src/Anagram";

export function testHiddenLengthAndCounts(): void {
  const c = new Anagram();
  assertEq(c.isAnagram("ab", "abc"), false);
  assertEq(c.isAnagram("aab", "abb"), false);
  assertEq(c.isAnagram("aabb", "baba"), true);
}

export function testHiddenEmptyAndSame(): void {
  const c = new Anagram();
  assertEq(c.isAnagram("", ""), true);
  assertEq(c.isAnagram("z", "z"), true);
  assertEq(c.isAnagram("a", "b"), false);
  assertEq(c.isAnagram("anagram", "nagaram"), true);
}
