export class BinarySearch {
  search(nums: number[], target: number): number {
    let lo = 0;
    let hi = nums.length;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      if (nums[mid] === target) return mid;
      if (nums[mid]! < target) lo = mid + 1;
      else hi = mid;
    }
    return -1;
  }
}
