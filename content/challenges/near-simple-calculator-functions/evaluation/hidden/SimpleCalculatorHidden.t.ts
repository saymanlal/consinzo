import { assertEq, assertThrows } from "near-sdk-js";
import { SimpleCalculator } from "../../src/SimpleCalculator";

export function testUnderflowAndIntegerDivision(): void {
  const calc = new SimpleCalculator();
  assertEq(calc.div(9, 2), 4);
  assertEq(calc.mul(99, 0), 0);
  assertThrows(() => calc.sub(3, 10), "Underflow");
}
