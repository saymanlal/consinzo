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
    /pub\s+fn\s+deposit\s*\(\s*env\s*:\s*Env\s*,\s*from\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)/,
    "Keep the signature deposit(env: Env, from: Address, amount: i128)"
  );
  assertRegex(
    src,
    /pub\s+fn\s+withdraw\s*\(\s*env\s*:\s*Env\s*,\s*owner\s*:\s*Address\s*,\s*to\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)/,
    "Keep the signature withdraw(env: Env, owner: Address, to: Address, amount: i128)"
  );
  assertRegex(
    src,
    /pub\s+fn\s+balance\s*\(\s*env\s*:\s*Env\s*,\s*id\s*:\s*Address\s*,?\s*\)\s*->\s*i128/,
    "Keep the signature balance(env: Env, id: Address) -> i128"
  );
}

export function testWithdrawAsksForASignature(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "withdraw"));
  assert(body.length > 0, "withdraw is missing or empty");
  assertRegex(
    body,
    /\.require_auth(_for_args)?\(/,
    "withdraw moves funds without asking anyone for a signature: call require_auth() on the right address"
  );
}

export function testWithdrawStillPaysOut(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "withdraw"));
  assertRegex(body, /"insufficientbalance"/, "withdraw must still panic with \"insufficient balance\" when the owner has too little");
  assertRegex(body, /write_balance\(&env,&owner,/, "withdraw must still lower the owner's vault balance with write_balance");
  assertRegex(body, /\.transfer\(/, "withdraw must still send the tokens out of the vault");
}

export function testDepositStillAuthorisesTheDepositor(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "deposit"));
  assertRegex(body, /from\.require_auth\(\)/, "deposit must keep from.require_auth()");
}
