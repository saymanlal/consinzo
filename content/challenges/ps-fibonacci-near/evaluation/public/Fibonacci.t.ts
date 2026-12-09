import { assertEq } from "near-sdk-js";
import { Fibonacci } from "../src/Fibonacci";

export function testFirstNumbers(): void {
  const c = new Fibonacci();
  assertEq(c.fib(0), 0);
  assertEq(c.fib(1), 1);
  assertEq(c.fib(2), 1);
}

export function testSixthIsEight(): void {
  const c = new Fibonacci();
  assertEq(c.fib(6), 8);
}
