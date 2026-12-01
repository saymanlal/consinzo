import { assert } from "near-sdk-js";

export class NumberBox {
  private storedValue = 0;

  constructor(initialValue = 0) {
    assert(Number.isInteger(initialValue) && initialValue >= 0, "initialValue must be non-negative integer");
    // TODO: store initialValue
  }

  getNumber(): number {
    return this.storedValue;
  }

  setNumber(_nextValue: number): number {
    // TODO: validate _nextValue is a non-negative integer, store it, and return it
    return this.storedValue;
  }

  clear(): number {
    // TODO: reset storedValue to 0 and return 0
    return this.storedValue;
  }
}
