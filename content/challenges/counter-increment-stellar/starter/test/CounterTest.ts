import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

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

export function testContractStructure(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(src, /#\[contract\]/, "Missing #[contract] attribute on the contract struct");
  assertRegex(src, /#\[contractimpl\]/, "Missing #[contractimpl] attribute on the impl block");
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertRegex(src, /pub\s+fn\s+increment\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/, "Keep the signature increment(env: Env) -> u32");
  assertRegex(src, /pub\s+fn\s+get_count\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/, "Keep the signature get_count(env: Env) -> u32");
  assertRegex(src, /pub\s+fn\s+reset\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*\{/, "Keep the signature reset(env: Env) with no return value");
}

export function testGetCountDefaultsToZero(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_count"));
  assert(body.length > 0, "get_count is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "get_count must read from env.storage().instance()");
  assertRegex(body, /\.get(::<[^>]*>)?\(&COUNT_KEY\)/, "get_count must call .get(&COUNT_KEY)");
  assertRegex(body, /\.unwrap_or\(0(_?u32)?\)/, "get_count must return 0 before any increment: use .unwrap_or(0)");
}

export function testIncrementReadsAddsOneAndSaves(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "increment"));
  assert(body.length > 0, "increment is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "increment must use env.storage().instance()");
  assertRegex(
    body,
    /\.get(::<[^>]*>)?\(&COUNT_KEY\)\.unwrap_or\(0(_?u32)?\)|get_count\(env\.clone\(\)\)/,
    "increment must read the current count with .get(&COUNT_KEY).unwrap_or(0)"
  );
  assertRegex(
    body,
    /\+=?1(_?u32)?(?![0-9A-Za-z_.])|\.checked_add\(1(_?u32)?\)/,
    "increment must add exactly 1 to the current count"
  );
  assertRegex(body, /\.set\(&COUNT_KEY,&/, "increment must save the new count with .set(&COUNT_KEY, &count)");
}

export function testIncrementReturnsTheNewCount(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "increment"));
  const tail = body.split(";").pop() ?? "";
  assert(
    tail.length > 0 || /\breturn\b/.test(fnBody(load(ws), "increment")),
    "increment must return the new count: end the function with the count and no semicolon"
  );
}

export function testResetStoresZero(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "reset"));
  assert(body.length > 0, "reset is missing or empty");
  assertRegex(
    body,
    /\.instance\(\)\.set\(&COUNT_KEY,&0(_?u32)?\)|\.instance\(\)\.remove\(&COUNT_KEY\)/,
    "reset must store 0 under COUNT_KEY in instance storage, for example .set(&COUNT_KEY, &0u32)"
  );
}
