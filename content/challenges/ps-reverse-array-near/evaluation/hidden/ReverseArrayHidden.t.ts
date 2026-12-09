import { assertEq } from "near-sdk-js";
import { ReverseArray } from "../../src/ReverseArray";

export function testHiddenEvenLength(): void {
  const c = new ReverseArray();
  assertEq(c.reverse([10, 20, 30, 40]).join(","), "40,30,20,10");
}

export function testHiddenSingleAndInputUntouched(): void {
  const c = new ReverseArray();
  assertEq(c.reverse([5]).join(","), "5");
  const input = [1, 2];
  c.reverse(input);
  assertEq(input.join(","), "1,2");
}
