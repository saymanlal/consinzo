import { assert, assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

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

export function testContractStructureAndSignatures(ws: ContractWorkspace): void {
  const src = load(ws);
  assertContains(src, "#[contract]", "Keep the #[contract] attribute on the contract struct");
  assertContains(src, "#[contractimpl]", "Keep the #[contractimpl] attribute on the impl block");
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertRegex(
    src,
    /pub\s+fn\s+set_fee\s*\(\s*env\s*:\s*Env\s*,\s*new_fee\s*:\s*u32\s*,?\s*\)/,
    "set_fee must keep the signature set_fee(env: Env, new_fee: u32) with no extra parameters"
  );
  assertRegex(
    src,
    /pub\s+fn\s+get_fee\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/,
    "get_fee must keep the signature get_fee(env: Env) -> u32"
  );
}

export function testAdminLoadedFromStorageAndAuthorised(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "set_fee");
  assert(body.length > 0, "Could not find the body of set_fee");
  const c = compact(body);
  assertRegex(
    c,
    /instance\(\)\.get(::<[^>]*>)?\(&DataKey::Admin\)/,
    "set_fee must read the admin from instance storage with .get(&DataKey::Admin)"
  );
  const binding = /let\s+(\w+)\s*(?::\s*Address\s*)?=[^;]*DataKey::Admin[^;]*;/.exec(body);
  const viaBinding =
    binding !== null && new RegExp("\\b" + binding[1] + "\\s*\\.\\s*require_auth\\(\\s*\\)").test(body);
  const viaChain = /DataKey::Admin\)[^;]*\.require_auth\(\)/.test(c);
  assert(
    viaBinding || viaChain,
    "Call require_auth() on the admin Address you loaded from storage, not on any other value"
  );
}

export function testAuthHappensBeforeTheWrite(ws: ContractWorkspace): void {
  const c = compact(fnBody(load(ws), "set_fee"));
  const authAt = c.search(/\.require_auth\(\)/);
  const setAt = c.search(/\.set\(/);
  assert(authAt >= 0, "set_fee must call require_auth()");
  assert(setAt >= 0, "set_fee must save the fee with .set(...)");
  assert(authAt < setAt, "Call require_auth() before writing the fee to storage");
}

export function testFeeSavedAndReadWithDefault(ws: ContractWorkspace): void {
  const src = load(ws);
  const setBody = compact(fnBody(src, "set_fee"));
  assertRegex(
    setBody,
    /instance\(\)\.set\(&DataKey::Fee,&new_fee\)/,
    "set_fee must save new_fee with env.storage().instance().set(&DataKey::Fee, &new_fee)"
  );
  const getBody = compact(fnBody(src, "get_fee"));
  assertRegex(
    getBody,
    /instance\(\)\.get(::<[^>]*>)?\(&DataKey::Fee\)/,
    "get_fee must read DataKey::Fee from instance storage"
  );
  assertRegex(
    getBody,
    /\.unwrap_or\(0(_?u32)?\)|\.unwrap_or_default\(\)/,
    "get_fee must return 0 when no fee was saved, for example with .unwrap_or(0)"
  );
}

export function testFeeAboveLimitIsRejected(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "set_fee");
  const limit = "(?:MAX_FEE|1_?000)\\b";
  const check = new RegExp(
    "new_fee\\s*>\\s*" + limit + "|new_fee\\s*<=\\s*" + limit + "|" +
      "(?:MAX_FEE|1_?000)\\s*<\\s*new_fee\\b|(?:MAX_FEE|1_?000)\\s*>=\\s*new_fee\\b"
  );
  assertRegex(body, check, "set_fee must reject new_fee > MAX_FEE (1000 itself is still allowed)");
  assertContains(body, '"fee too high"', 'A fee above the limit must panic with the message "fee too high"');
}
