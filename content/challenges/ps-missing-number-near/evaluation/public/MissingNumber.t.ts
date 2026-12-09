import { assertEq } from "near-sdk-js";
import { MissingNumber } from "../src/MissingNumber";

export function testMissingInMiddle(): void {
  const c = new MissingNumber();
  assertEq(c.missingNumber([3, 0, 1]), 2);
}

export function testMissingAtEnd(): void {
  const c = new MissingNumber();
  assertEq(c.missingNumber([0, 1]), 2);
}
