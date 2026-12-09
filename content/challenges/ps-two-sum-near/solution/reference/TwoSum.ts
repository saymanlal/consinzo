import { assert } from "near-sdk-js";

export class TwoSum {
  twoSum(nums: number[], target: number): number[] {
    for (let i = 0; i < nums.length; i++) {
      for (let j = i + 1; j < nums.length; j++) {
        if (nums[i]! + nums[j]! === target) return [i, j];
      }
    }
    assert(false, "NoSolution");
    return [];
  }
}
