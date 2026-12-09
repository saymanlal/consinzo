import { assertEq } from "near-sdk-js";
import { ReverseString } from "../src/ReverseString";

export function testReversesWord(): void {
  const c = new ReverseString();
  assertEq(c.reverse("abc"), "cba");
}

export function testEmpty(): void {
  const c = new ReverseString();
  assertEq(c.reverse(""), "");
}
