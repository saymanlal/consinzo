import { assertEq, assertThrows } from "near-sdk-js";
import { ArrayMax } from "../src/ArrayMax";

export function testFindsLargest(): void {
  const c = new ArrayMax();
  assertEq(c.max([3, 9, 2]), 9);
}

export function testEmptyArrayThrows(): void {
  const c = new ArrayMax();
  assertThrows(() => c.max([]), "EmptyArray");
}
