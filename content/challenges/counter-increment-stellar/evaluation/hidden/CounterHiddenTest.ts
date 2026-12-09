import { assert, assertEq, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

function fnBody(src: string, name: string): string {
  const m = new RegExp("fn\\s+" + name + "\\s*[(<]").exec(src);
  if (!m) return "";
  const open = src.indexOf("{", m.index);
  if (open < 0) return "";
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return src.slice(open + 1, i);
    }
  }
  return "";
}

function squash(text: string): string {
  return text.replace(/\s+/g, "");
}

function count(text: string, pattern: RegExp): number {
  const found = text.match(pattern);
  return found ? found.length : 0;
}

function load(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs"));
}

export function testHiddenIncrementBuildsOnStoredValue(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "increment"));
  const readAt = body.search(/\.get(::<[^>]*>)?\(&COUNT_KEY\)|get_count\(/);
  const writeAt = body.search(/\.set\(&COUNT_KEY,&/);
  assert(readAt >= 0, "increment must read the stored count");
  assert(writeAt > readAt, "increment must read the stored count before saving the new one");
  assert(!/\.set\(&COUNT_KEY,&\(?\d/.test(body), "increment must save the computed count, not a fixed number");
  const tail = body.split(";").pop() ?? "";
  assert(!/^\d/.test(tail) && !/return\d/.test(body), "increment must return the computed count, not a fixed number");
}

export function testHiddenIncrementAddsExactlyOnce(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "increment"));
  const plus = count(body, /\+/g);
  const checked = count(body, /\.checked_add\(/g);
  assertEq(plus + checked, 1, "increment must add to the count exactly once per call");
  assertEq(count(body, /\.set\(/g), 1, "increment must write the count exactly once per call");
  assert(!/wrapping_|saturating_|-=|\*=/.test(body), "increment must simply add 1");
}

export function testHiddenReadsAndResetLeaveCountCorrect(ws: ContractWorkspace): void {
  const src = load(ws);
  const getter = squash(fnBody(src, "get_count"));
  assert(!/\.set\(|\.remove\(|increment\(/.test(getter), "get_count must not change the count");
  const reset = squash(fnBody(src, "reset"));
  assert(!/\+|increment\(/.test(reset), "reset must leave the count at exactly 0");
  assert(!/\.set\(&COUNT_KEY,&[1-9]/.test(reset), "reset must store 0");
  assert(!/\.persistent\s*\(\s*\)|\.temporary\s*\(\s*\)/.test(src), "Use instance storage only");
}
