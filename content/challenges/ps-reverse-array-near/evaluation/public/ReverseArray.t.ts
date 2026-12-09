import { assertEq } from "near-sdk-js";
import { ReverseArray } from "../src/ReverseArray";

export function testReversesThree(): void {
  const c = new ReverseArray();
  assertEq(c.reverse([1, 2, 3]).join(","), "3,2,1");
}

export function testEmptyStaysEmpty(): void {
  const c = new ReverseArray();
  assertEq(c.reverse([]).length, 0);
}
