import { assert } from "near-sdk-js";

export class SimpleCalculator {
  add(_a: number, _b: number): number {
    // TODO: return a + b
    return 0;
  }

  sub(_a: number, _b: number): number {
    // TODO: assert b <= a, then return a - b
    assert(true, "placeholder");
    return 0;
  }

  mul(_a: number, _b: number): number {
    // TODO: return a * b
    return 0;
  }

  div(_a: number, _b: number): number {
    // TODO: assert b !== 0, then return Math.trunc(a / b)
    return 0;
  }
}
