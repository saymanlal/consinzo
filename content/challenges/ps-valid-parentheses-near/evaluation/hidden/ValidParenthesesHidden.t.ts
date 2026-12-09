import { assertEq } from "near-sdk-js";
import { ValidParentheses } from "../../src/ValidParentheses";

export function testHiddenNestedAndEmpty(): void {
  const c = new ValidParentheses();
  assertEq(c.isValid(""), true);
  assertEq(c.isValid("{[()]}"), true);
  assertEq(c.isValid("((()))[]"), true);
}

export function testHiddenCloserFirstAndLeftover(): void {
  const c = new ValidParentheses();
  assertEq(c.isValid(")"), false);
  assertEq(c.isValid("())"), false);
  assertEq(c.isValid("(()"), false);
  assertEq(c.isValid("(]"), false);
  assertEq(c.isValid("}{"), false);
}
