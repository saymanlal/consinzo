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
  assertRegex(
    src,
    /pub\s+fn\s+set_number\s*\(\s*env\s*:\s*Env\s*,\s*value\s*:\s*u32\s*,?\s*\)/,
    "Keep the signature set_number(env: Env, value: u32)"
  );
  assertRegex(
    src,
    /pub\s+fn\s+get_number\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/,
    "Keep the signature get_number(env: Env) -> u32"
  );
}

export function testSetNumberWritesToInstanceStorage(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "set_number"));
  assert(body.length > 0, "set_number is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "set_number must use env.storage().instance()");
  assertRegex(
    body,
    /\.set\(&NUMBER_KEY,&value\)/,
    "set_number must call .set(&NUMBER_KEY, &value) to save the number"
  );
}

export function testGetNumberReadsTheSameKey(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_number"));
  assert(body.length > 0, "get_number is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "get_number must use env.storage().instance()");
  assertRegex(
    body,
    /\.get(::<[^>]*>)?\(&NUMBER_KEY\)/,
    "get_number must call .get(&NUMBER_KEY) so it reads what set_number saved"
  );
}

export function testGetNumberFallsBackToZero(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_number"));
  assertRegex(
    body,
    /\.unwrap_or\(0(_?u32)?\)/,
    "get_number must return 0 when nothing is stored: finish the read with .unwrap_or(0)"
  );
}
