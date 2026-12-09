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
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "The contract must not contain todo!() or unimplemented!()");
  assertRegex(
    src,
    /pub\s+fn\s+initialize\s*\(\s*env\s*:\s*Env\s*,\s*admin\s*:\s*Address\s*,\s*fee_bps\s*:\s*u32\s*,?\s*\)/,
    "Keep the signature initialize(env: Env, admin: Address, fee_bps: u32)"
  );
  assertRegex(
    src,
    /pub\s+fn\s+set_admin\s*\(\s*env\s*:\s*Env\s*,\s*new_admin\s*:\s*Address\s*,?\s*\)/,
    "Keep the signature set_admin(env: Env, new_admin: Address)"
  );
}

export function testInitializeChecksForAnExistingAdmin(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  assert(body.length > 0, "initialize is missing or empty");
  assertRegex(
    body,
    /\.instance\(\)\.has\(&DataKey::Admin\)/,
    "initialize can be called again by anyone: check env.storage().instance().has(&DataKey::Admin) first"
  );
}

export function testInitializeRejectsASecondCall(ws: ContractWorkspace): void {
  const raw = fnBody(load(ws), "initialize");
  assertRegex(
    raw,
    /(panic|assert)!\s*\([^;]*"already initialized"/,
    "initialize must panic with the message \"already initialized\" when an admin is already stored"
  );
}

export function testInitializeStillSetsUpTheContract(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  assertRegex(body, /\.set\(&DataKey::Admin,&admin\)/, "initialize must still store the admin");
  assertRegex(body, /\.set\(&DataKey::FeeBps,&fee_bps\)/, "initialize must still store the starting fee");
}
