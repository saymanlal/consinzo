export class MissingNumber {
  missingNumber(nums: number[]): number {
    const n = nums.length;
    let missing = (n * (n + 1)) / 2;
    for (const v of nums) missing -= v;
    return missing;
  }
}
