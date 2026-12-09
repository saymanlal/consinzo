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

export function testHiddenNoWrappingOrSaturatingMaths(ws: ContractWorkspace): void {
  const src = load(ws);
  assert(!/\bwrapping_\w+\s*\(/.test(src), "Do not use wrapping_ methods: they hide overflow");
  assert(!/\bsaturating_\w+\s*\(/.test(src), "Do not use saturating_ methods: they hide overflow");
  assert(!/\boverflowing_\w+\s*\(|\bunchecked_\w+\s*\(/.test(src), "Use the checked_ methods only");
}

export function testHiddenFailureAlwaysPanics(ws: ContractWorkspace): void {
  const src = load(ws);
  for (const name of ["add", "sub", "mul"]) {
    const raw = fnBody(src, name);
    const body = squash(raw);
    assert(
      !/\.unwrap_or\(|\.unwrap_or_default\(|\.unwrap_unchecked\(/.test(body),
      name + " must panic on failure, not return a stand-in value"
    );
    assert(
      !/\.unwrap_or_else\(/.test(body) || /panic/.test(body),
      name + " must panic on failure, not return a stand-in value"
    );
    assert(
      !/\b[ab]\s*[-+*]\s*[ab]\b/.test(raw),
      name + " must not use the plain + - * operators on a and b"
    );
    assert(!/\.storage\s*\(/.test(raw), name + " is stateless and must not touch storage");
  }
}

export function testHiddenEachFunctionUsesItsOwnOperation(ws: ContractWorkspace): void {
  const src = load(ws);
  const add = squash(fnBody(src, "add"));
  const sub = squash(fnBody(src, "sub"));
  const mul = squash(fnBody(src, "mul"));
  assert(!/checked_(sub|mul|div)/.test(add), "add must only add");
  assert(!/checked_(add|mul|div)/.test(sub), "sub must only subtract");
  assert(!/checked_(add|sub|div)/.test(mul), "mul must only multiply");
  assert(!/\bb\.checked_sub\(a\)/.test(sub), "sub must compute a minus b, not b minus a");
  assertEq(count(add, /checked_add\(/g), 1, "add must call checked_add once");
  assertEq(count(sub, /checked_sub\(/g), 1, "sub must call checked_sub once");
  assertEq(count(mul, /checked_mul\(/g), 1, "mul must call checked_mul once");
}
