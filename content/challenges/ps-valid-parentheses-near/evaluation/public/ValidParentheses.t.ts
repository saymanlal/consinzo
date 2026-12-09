import { assertEq } from "near-sdk-js";
import { ValidParentheses } from "../src/ValidParentheses";

export function testValid(): void {
  const c = new ValidParentheses();
  assertEq(c.isValid("()"), true);
  assertEq(c.isValid("()[]{}"), true);
}

export function testInvalid(): void {
  const c = new ValidParentheses();
  assertEq(c.isValid("([)]"), false);
  assertEq(c.isValid("("), false);
}
