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

export function testHiddenLaterSetOverwritesEarlierValue(ws: ContractWorkspace): void {
  const raw = fnBody(load(ws), "set_number");
  const body = squash(raw);
  assert(!/\.has\(/.test(body), "set_number must not check for an existing value: it always overwrites");
  assert(!/\bif\b|\bmatch\b/.test(raw), "set_number must save unconditionally so a later call replaces the earlier value");
  assertEq(count(body, /\.set\(/g), 1, "set_number must write exactly once");
  assert(!/\b(todo|unimplemented|panic)!\s*\(/.test(raw), "set_number must not panic");
}

export function testHiddenGetterIsReadOnlyAndNeverPanics(ws: ContractWorkspace): void {
  const raw = fnBody(load(ws), "get_number");
  const body = squash(raw);
  assert(!/\.set\(|\.remove\(/.test(body), "get_number must only read, never write");
  assert(!/\.unwrap\(\)|\.expect\(|panic!/.test(body), "get_number must not panic when nothing is stored");
  assert(!/^return0;?$|^0$/.test(body), "get_number must read storage, not return a fixed 0");
}

export function testHiddenOnlyInstanceStorageWithShortSymbolKey(ws: ContractWorkspace): void {
  const src = load(ws);
  assert(!/\.persistent\s*\(\s*\)|\.temporary\s*\(\s*\)/.test(src), "Use instance storage only");
  assertRegex(
    src,
    /const\s+NUMBER_KEY\s*:\s*Symbol\s*=\s*symbol_short!\s*\(\s*"NUMBER"\s*\)\s*;/,
    "Keep the key as const NUMBER_KEY: Symbol = symbol_short!(\"NUMBER\")"
  );
}
