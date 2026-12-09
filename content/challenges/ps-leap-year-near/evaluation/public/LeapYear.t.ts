import { assertEq } from "near-sdk-js";
import { LeapYear } from "../src/LeapYear";

export function testOrdinaryYears(): void {
  const c = new LeapYear();
  assertEq(c.isLeapYear(2024), true);
  assertEq(c.isLeapYear(2023), false);
}

export function testCenturies(): void {
  const c = new LeapYear();
  assertEq(c.isLeapYear(1900), false);
  assertEq(c.isLeapYear(2000), true);
}
