export class PalindromeNumber {
  isPalindrome(n: number): boolean {
    let reversed = 0;
    for (let t = n; t !== 0; t = Math.trunc(t / 10)) reversed = reversed * 10 + (t % 10);
    return reversed === n;
  }
}
