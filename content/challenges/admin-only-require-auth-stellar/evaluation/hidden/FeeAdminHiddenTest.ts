import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

function fnBody(src: string, name: string): string {
  const m = new RegExp("fn\\s+" + name + "\\s*\\(").exec(src);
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

function compact(s: string): string {
  return s.replace(/\s+/g, "");
}

function load(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs"));
}

export function testHiddenUninitialisedContractPanics(ws: ContractWorkspace): void {
  const c = compact(fnBody(load(ws), "set_fee"));
  const unwraps = /DataKey::Admin\)[^;]*?\.(unwrap\(\)|expect\(|unwrap_or_else\()/.test(c);
  const matches = /None=>\{?panic!|else\{panic!/.test(c);
  assert(
    unwraps || matches,
    "set_fee must panic when no admin is stored (use .unwrap() or .expect(...) on the admin lookup)"
  );
  assert(
    !/DataKey::Admin\)[^;]*?\.unwrap_or\(/.test(c),
    "Do not fall back to a default admin address when none is stored"
  );
}

export function testHiddenLimitCheckedBeforeWriteAndConstantIntact(ws: ContractWorkspace): void {
  const src = load(ws);
  const c = compact(fnBody(src, "set_fee"));
  const checkAt = c.search(/"feetoohigh"/);
  const setAt = c.search(/\.set\(/);
  assert(checkAt >= 0 && setAt >= 0, "set_fee needs both the fee limit check and the storage write");
  assert(checkAt < setAt, "Check the fee limit before writing the fee to storage");
  assert(
    !/new_fee>=(MAX_FEE|1_?000)/.test(c),
    "A fee of exactly 1000 must be accepted: compare with > and not >="
  );
  if (/const\s+MAX_FEE/.test(src)) {
    assertRegex(src, /const\s+MAX_FEE\s*:\s*u32\s*=\s*1_?000\s*;/, "MAX_FEE must stay at 1000");
  }
}

export function testHiddenOnlyInstanceStorageAndReadOnlyGetter(ws: ContractWorkspace): void {
  const src = load(ws);
  const setBody = compact(fnBody(src, "set_fee"));
  const getBody = compact(fnBody(src, "get_fee"));
  assert(
    !/persistent\(\)|temporary\(\)/.test(setBody + getBody),
    "The fee belongs in instance storage, not persistent or temporary storage"
  );
  assert(!/require_auth/.test(getBody), "get_fee is a public read and must not require authorisation");
  assert(!/\.set\(|\.remove\(/.test(getBody), "get_fee must not change storage");
}

export function testHiddenInitializeGuardUntouched(ws: ContractWorkspace): void {
  const src = load(ws);
  const init = compact(fnBody(src, "initialize"));
  assertRegex(init, /\.has\(&DataKey::Admin\)/, "initialize must still refuse to run twice");
  assertRegex(init, /\.set\(&DataKey::Admin,&admin\)/, "initialize must still store the admin");
  assert(
    !/fn\s+set_fee\s*\([^)]*Address/.test(src),
    "set_fee must not accept an Address parameter: the admin comes from storage"
  );
}
