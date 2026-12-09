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

const POSITIVE_GUARD = /amount\s*<=\s*0\b|amount\s*<\s*1\b|amount\s*>\s*0\b|amount\s*>=\s*1\b|\b0\s*>=\s*amount\b|\b0\s*<\s*amount\b/;

export function testBalancesLiveInPersistentStorage(ws: ContractWorkspace): void {
  const src = load(ws);
  const c = compact(src);
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertContains(src, "#[contractimpl]", "Keep the #[contractimpl] attribute on the impl block");
  assertRegex(src, /Balance\s*\(\s*Address\s*\)/, "Keep the DataKey::Balance(Address) storage key");
  assertRegex(
    c,
    /persistent\(\)\.get(::<[^>]*>)?\(&(DataKey::Balance\(|\w+\))/,
    "Read balances with env.storage().persistent().get(...) using a DataKey::Balance key"
  );
  assertRegex(
    c,
    /persistent\(\)\.set\(&(DataKey::Balance\(|\w+,)/,
    "Save balances with env.storage().persistent().set(...) using a DataKey::Balance key"
  );
  assert(
    (c.match(/DataKey::Balance\(/g) ?? []).length >= 1,
    "Build the storage key with DataKey::Balance(address)"
  );
  assertRegex(
    c,
    /\.unwrap_or\(0(_?i128)?\)|\.unwrap_or_default\(\)/,
    "A missing balance must read as 0, for example with .unwrap_or(0)"
  );
}

export function testMintIncreasesReceiverBalance(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = fnBody(src, "mint");
  assert(body.length > 0, "Could not find the body of mint");
  assertRegex(
    src,
    /pub\s+fn\s+mint\s*\(\s*env\s*:\s*Env\s*,\s*to\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)/,
    "mint must keep the signature mint(env: Env, to: Address, amount: i128)"
  );
  assertRegex(
    body,
    /\+\s*amount\b|\+=\s*amount\b|amount\s*\+\s*\w|checked_add\s*\(\s*amount\s*\)/,
    "mint must add amount to the receiver's current balance"
  );
  assertRegex(body, /\bto\b/, "mint must update the balance of `to`");
}

export function testTransferRequiresSenderAuth(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = fnBody(src, "transfer");
  assert(body.length > 0, "Could not find the body of transfer");
  assertRegex(
    src,
    /pub\s+fn\s+transfer\s*\(\s*env\s*:\s*Env\s*,\s*from\s*:\s*Address\s*,\s*to\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)/,
    "transfer must keep the signature transfer(env: Env, from: Address, to: Address, amount: i128)"
  );
  assertRegex(body, /\bfrom\s*\.\s*require_auth\s*\(\s*\)/, "transfer must call from.require_auth()");
  assert(!/\bto\s*\.\s*require_auth/.test(body), "The receiver does not need to sign: only `from` authorises a transfer");
}

export function testTransferMovesTheAmount(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "transfer");
  assertRegex(
    body,
    /-\s*amount\b|-=\s*amount\b|checked_sub\s*\(\s*amount\s*\)/,
    "transfer must subtract amount from the sender's balance"
  );
  assertRegex(
    body,
    /\+\s*amount\b|\+=\s*amount\b|amount\s*\+\s*\w|checked_add\s*\(\s*amount\s*\)/,
    "transfer must add amount to the receiver's balance"
  );
}

export function testTransferRejectsBadAmounts(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "transfer");
  assertContains(body, '"insufficient balance"', 'transfer must panic with "insufficient balance" when the sender has too little');
  assertRegex(
    body,
    /[\w)]\s*<\s*amount\b|\bamount\s*>\s*[A-Za-z_]|[\w)]\s*>=\s*amount\b|\bamount\s*<=\s*[A-Za-z_]/,
    "transfer must compare the sender's balance with amount before moving tokens"
  );
  assertRegex(body, POSITIVE_GUARD, "transfer must reject an amount of zero or less");
}
