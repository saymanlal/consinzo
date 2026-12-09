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

const PANICS = /\.expect\("[^"]+"\)|panic!\("[^"]+"|panic_with_error!\(/;

export function testContractStructure(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(src, /#\[contract\]/, "Missing #[contract] attribute on the contract struct");
  assertRegex(src, /#\[contractimpl\]/, "Missing #[contractimpl] attribute on the impl block");
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "Remove every todo!() placeholder");
  for (const name of ["add", "sub", "mul"]) {
    assertRegex(
      src,
      new RegExp("pub\\s+fn\\s+" + name + "\\s*\\(\\s*(_?env\\s*:\\s*Env\\s*,\\s*)?a\\s*:\\s*u32\\s*,\\s*b\\s*:\\s*u32\\s*,?\\s*\\)\\s*->\\s*u32"),
      "Keep the signature " + name + "(a: u32, b: u32) -> u32"
    );
  }
}

export function testAddUsesCheckedAdd(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "add"));
  assert(body.length > 0, "add is missing or empty");
  assertRegex(body, /\ba\.checked_add\(b\)|\bb\.checked_add\(a\)/, "add must compute the sum with a.checked_add(b)");
  assertRegex(body, PANICS, "add must panic with a clear message on overflow, for example .expect(\"overflow\")");
}

export function testSubUsesCheckedSub(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "sub"));
  assert(body.length > 0, "sub is missing or empty");
  assertRegex(body, /\ba\.checked_sub\(b\)/, "sub must compute a minus b with a.checked_sub(b)");
  assertRegex(body, PANICS, "sub must panic with a clear message on underflow, for example .expect(\"underflow\")");
}

export function testMulUsesCheckedMul(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "mul"));
  assert(body.length > 0, "mul is missing or empty");
  assertRegex(body, /\ba\.checked_mul\(b\)|\bb\.checked_mul\(a\)/, "mul must compute the product with a.checked_mul(b)");
  assertRegex(body, PANICS, "mul must panic with a clear message on overflow, for example .expect(\"overflow\")");
}
