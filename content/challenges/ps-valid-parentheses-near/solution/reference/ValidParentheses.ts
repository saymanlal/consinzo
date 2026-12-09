export class ValidParentheses {
  isValid(text: string): boolean {
    const stack: string[] = [];
    const openerFor: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
    for (const ch of text) {
      if (ch === "(" || ch === "[" || ch === "{") {
        stack.push(ch);
      } else if (stack.pop() !== openerFor[ch]) {
        return false;
      }
    }
    return stack.length === 0;
  }
}
