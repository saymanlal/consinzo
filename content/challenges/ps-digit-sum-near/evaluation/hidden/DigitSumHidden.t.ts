import { assertEq } from "near-sdk-js";
import { DigitSum } from "../../src/DigitSum";

export function testHiddenWithZeros(): void {
  const c = new DigitSum();
  assertEq(c.digitSum(1000), 1);
  assertEq(c.digitSum(9009), 18);
}

export function testHiddenLarge(): void {
  const c = new DigitSum();
  assertEq(c.digitSum(9), 9);
  assertEq(c.digitSum(987654321), 45);
}
