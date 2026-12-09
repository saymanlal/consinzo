import { assertEq } from "near-sdk-js";
import { LeapYear } from "../../src/LeapYear";

export function testHiddenMoreCenturies(): void {
  const c = new LeapYear();
  assertEq(c.isLeapYear(2100), false);
  assertEq(c.isLeapYear(1700), false);
  assertEq(c.isLeapYear(2400), true);
  assertEq(c.isLeapYear(1600), true);
}

export function testHiddenOrdinary(): void {
  const c = new LeapYear();
  assertEq(c.isLeapYear(1996), true);
  assertEq(c.isLeapYear(2022), false);
  assertEq(c.isLeapYear(2026), false);
  assertEq(c.isLeapYear(4), true);
}
