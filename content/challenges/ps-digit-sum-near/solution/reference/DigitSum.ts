export class DigitSum {
  digitSum(n: number): number {
    let total = 0;
    for (let t = n; t !== 0; t = Math.trunc(t / 10)) total += t % 10;
    return total;
  }
}
