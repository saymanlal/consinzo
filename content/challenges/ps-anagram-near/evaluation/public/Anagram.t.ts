import { assertEq } from "near-sdk-js";
import { Anagram } from "../src/Anagram";

export function testAnagram(): void {
  const c = new Anagram();
  assertEq(c.isAnagram("listen", "silent"), true);
}

export function testNotAnagram(): void {
  const c = new Anagram();
  assertEq(c.isAnagram("rat", "car"), false);
}
