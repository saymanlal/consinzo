export class Anagram {
  isAnagram(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    const counts = new Map<string, number>();
    for (const ch of a) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    for (const ch of b) {
      const left = counts.get(ch) ?? 0;
      if (left === 0) return false;
      counts.set(ch, left - 1);
    }
    return true;
  }
}
