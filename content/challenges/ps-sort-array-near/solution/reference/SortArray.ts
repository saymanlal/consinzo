export class SortArray {
  sort(nums: number[]): number[] {
    const out = [...nums];
    for (let i = 1; i < out.length; i++) {
      const value = out[i]!;
      let j = i;
      while (j > 0 && out[j - 1]! > value) {
        out[j] = out[j - 1]!;
        j--;
      }
      out[j] = value;
    }
    return out;
  }
}
