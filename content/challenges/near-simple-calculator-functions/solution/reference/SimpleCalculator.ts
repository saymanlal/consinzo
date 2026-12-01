import { assert } from "near-sdk-js";

export class SimpleCalculator {
  add(a: number, b: number): number {
    return a + b;
  }

  sub(a: number, b: number): number {
    assert(b <= a, "Underflow");
    return a - b;
  }

  mul(a: number, b: number): number {
    return a * b;
  }

  div(a: number, b: number): number {
    assert(b !== 0, "DivisionByZero");
    return Math.trunc(a / b);
  }
}
