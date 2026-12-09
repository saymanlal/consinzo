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
    /pub\s+fn\s+initialize\s*\(\s*env\s*:\s*Env\s*,\s*admin\s*:\s*Address\s*,?\s*\)/,
    "Keep the signature initialize(env: Env, admin: Address)"
  );
  assertRegex(src, /pub\s+fn\s+get_admin\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*Address/, "Keep the signature get_admin(env: Env) -> Address");
}

export function testInitializeStoresTheAdmin(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  assert(body.length > 0, "initialize is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "initialize must use env.storage().instance()");
  assertRegex(body, /\.set\(&ADMIN_KEY,&admin\)/, "initialize must save the admin with .set(&ADMIN_KEY, &admin)");
}

export function testInitializeRejectsASecondCall(ws: ContractWorkspace): void {
  const raw = fnBody(load(ws), "initialize");
  const body = squash(raw);
  const checkAt = body.search(/\.instance\(\)\.has\(&ADMIN_KEY\)/);
  const writeAt = body.search(/\.set\(&ADMIN_KEY,/);
  assert(checkAt >= 0, "initialize must check env.storage().instance().has(&ADMIN_KEY)");
  assert(writeAt > checkAt, "initialize must check for an existing admin before saving the new one");
  assertRegex(
    raw,
    /(panic|assert)!\s*\([^;]*"already initialized"/,
    "initialize must panic with the message \"already initialized\" when an admin is already stored"
  );
}

export function testGetAdminReturnsStoredAddressOrFailsClearly(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_admin"));
  assert(body.length > 0, "get_admin is missing or empty");
  assertRegex(body, /\.instance\(\)\.get(::<[^>]*>)?\(&ADMIN_KEY\)/, "get_admin must read instance storage with .get(&ADMIN_KEY)");
  assertRegex(
    body,
    /\.expect\("[^"]+"\)|panic!\("[^"]+"|panic_with_error!\(|\.unwrap\(\)/,
    "get_admin must panic clearly when no admin is stored, for example .expect(\"not initialized\")"
  );
}
