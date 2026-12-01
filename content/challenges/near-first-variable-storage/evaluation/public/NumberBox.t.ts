import { assertEq, assertThrows } from "near-sdk-js";
import { NumberBox } from "../src/NumberBox";

export function testInitialNumber(): void {
  const box = new NumberBox(42);
  assertEq(box.getNumber(), 42);
}

export function testSetNumberUpdatesState(): void {
  const box = new NumberBox(42);
  assertEq(box.setNumber(99), 99);
  assertEq(box.getNumber(), 99);
}

export function testClearResetsToZero(): void {
  const box = new NumberBox(42);
  assertEq(box.clear(), 0);
  assertEq(box.getNumber(), 0);
}

export function testRejectsNegativeInput(): void {
  const box = new NumberBox(10);
  assertThrows(() => box.setNumber(-1), "non-negative");
}
