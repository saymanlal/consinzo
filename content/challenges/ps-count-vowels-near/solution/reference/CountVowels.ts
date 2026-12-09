export class CountVowels {
  countVowels(text: string): number {
    let count = 0;
    for (const ch of text.toLowerCase()) {
      if ("aeiou".includes(ch)) count++;
    }
    return count;
  }
}
