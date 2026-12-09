import { assertEq } from "near-sdk-js";
import { FizzBuzz } from "../../src/FizzBuzz";

export function testHiddenMultiDigitNumbers(): void {
  const c = new FizzBuzz();
  assertEq(c.fizzBuzz(98), "98");
  assertEq(c.fizzBuzz(1001), "1001");
}

export function testHiddenLargeMultiples(): void {
  const c = new FizzBuzz();
  assertEq(c.fizzBuzz(300), "FizzBuzz");
  assertEq(c.fizzBuzz(303), "Fizz");
  assertEq(c.fizzBuzz(305), "Buzz");
  assertEq(c.fizzBuzz(1), "1");
}
