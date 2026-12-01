import { assert } from "near-sdk-js";

export class NumberBox {
  private storedValue = 0;

  constructor(initialValue = 0) {
    assert(Number.isInteger(initialValue) && initialValue >= 0, "initialValue must be non-negative integer");
    this.storedValue = initialValue;
  }

  getNumber(): number {
    return this.storedValue;
  }

  setNumber(nextValue: number): number {
    assert(Number.isInteger(nextValue) && nextValue >= 0, "nextValue must be non-negative integer");
    this.storedValue = nextValue;
    return this.storedValue;
  }

  clear(): number {
    this.storedValue = 0;
    return 0;
  }
}
