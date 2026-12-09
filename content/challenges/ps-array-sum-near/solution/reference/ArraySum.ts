export class ArraySum {
  sum(nums: number[]): number {
    let total = 0;
    for (const n of nums) total += n;
    return total;
  }
}
