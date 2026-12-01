import { assertEq, assertThrows } from "near-sdk-js";
import { NumberBox } from "../../src/NumberBox";

export function testMultipleUpdatesAndValidation(): void {
  assertThrows(() => new NumberBox(-5), "non-negative");
  const box = new NumberBox(7);
  assertEq(box.getNumber(), 7);
  box.setNumber(123456);
  assertEq(box.getNumber(), 123456);
  box.clear();
  assertEq(box.getNumber(), 0);
}
