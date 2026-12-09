import { assertEq } from "near-sdk-js";
import { CountVowels } from "../src/CountVowels";

export function testLowercase(): void {
  const c = new CountVowels();
  assertEq(c.countVowels("hello"), 2);
}

export function testNoVowels(): void {
  const c = new CountVowels();
  assertEq(c.countVowels("SKY"), 0);
}
