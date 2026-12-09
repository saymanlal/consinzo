import { assert } from "near-sdk-js";

export class ArrayMax {
  max(nums: number[]): number {
    assert(nums.length > 0, "EmptyArray");
    let best = nums[0]!;
    for (const n of nums) if (n > best) best = n;
    return best;
  }
}
