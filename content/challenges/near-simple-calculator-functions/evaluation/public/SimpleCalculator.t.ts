import { assertEq, assertThrows } from "near-sdk-js";
import { SimpleCalculator } from "../src/SimpleCalculator";

export function testAddAndMul(): void {
  const calc = new SimpleCalculator();
  assertEq(calc.add(12, 30), 42);
  assertEq(calc.mul(6, 7), 42);
}

export function testSubAndDiv(): void {
  const calc = new SimpleCalculator();
  assertEq(calc.sub(50, 8), 42);
  assertEq(calc.div(84, 2), 42);
}

export function testDivisionByZeroThrows(): void {
  const calc = new SimpleCalculator();
  assertThrows(() => calc.div(10, 0), "DivisionByZero");
}
