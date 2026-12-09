import { assertEq } from "near-sdk-js";
import { DigitSum } from "../src/DigitSum";

export function testThreeDigits(): void {
  const c = new DigitSum();
  assertEq(c.digitSum(123), 6);
}

export function testZero(): void {
  const c = new DigitSum();
  assertEq(c.digitSum(0), 0);
}
