import { assertEq } from "near-sdk-js";
import { Fibonacci } from "../../src/Fibonacci";

export function testHiddenTenAndTwenty(): void {
  const c = new Fibonacci();
  assertEq(c.fib(10), 55);
  assertEq(c.fib(20), 6765);
}

export function testHiddenFifty(): void {
  const c = new Fibonacci();
  assertEq(c.fib(50), 12586269025);
}
