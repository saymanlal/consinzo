import { assertEq } from "near-sdk-js";
import { FizzBuzz } from "../src/FizzBuzz";

export function testFizzAndBuzz(): void {
  const c = new FizzBuzz();
  assertEq(c.fizzBuzz(9), "Fizz");
  assertEq(c.fizzBuzz(10), "Buzz");
}

export function testFizzBuzz(): void {
  const c = new FizzBuzz();
  assertEq(c.fizzBuzz(15), "FizzBuzz");
}

export function testPlainNumber(): void {
  const c = new FizzBuzz();
  assertEq(c.fizzBuzz(7), "7");
}
