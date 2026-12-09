export class ReverseArray {
  reverse(nums: number[]): number[] {
    const out: number[] = [];
    for (let i = nums.length - 1; i >= 0; i--) out.push(nums[i]!);
    return out;
  }
}
