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

export function testHiddenTheOwnerIsTheOneWhoSigns(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "withdraw"));
  assertRegex(
    body,
    /(^|[;{}])owner\.require_auth(_for_args)?\(/,
    "withdraw must call owner.require_auth(): the owner of the balance is the one who must sign"
  );
  assert(
    !/(^|[^A-Za-z0-9_])to\.require_auth/.test(body),
    "Do not ask `to` for a signature: the receiver gives nothing up, and an attacker can always sign as the receiver"
  );
  assert(
    !/current_contract_address\(\)\.require_auth/.test(body),
    "The vault authorising itself proves nothing about the owner"
  );
}

export function testHiddenAuthorisationComesFirst(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "withdraw"));
  const authAt = body.search(/owner\.require_auth(_for_args)?\(/);
  assert(authAt >= 0, "withdraw must call owner.require_auth()");
  const firstUse = body.search(/read_balance\(|write_balance\(|\.storage\(\)|\.transfer\(|token_client\(/);
  assert(firstUse >= 0, "withdraw must still read the balance and send tokens");
  assert(authAt < firstUse, "owner.require_auth() must run before any balance read, balance write or token transfer");
  const before = body.slice(0, authAt);
  assert(
    !/\{/.test(before) || /^ifamount<=0\{panic!\("amountmustbepositive"\);?\}$/.test(before),
    "owner.require_auth() must run on every call: do not put it inside an if, match or loop"
  );
}

export function testHiddenChecksAndAccountingIntact(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "withdraw"));
  assertRegex(body, /ifamount<=0\{panic!\("amountmustbepositive"\)/, "withdraw must still reject amounts that are zero or negative");
  assertRegex(body, /ifbalance<amount\{panic!\("insufficientbalance"\)/, "withdraw must still reject amounts above the owner's balance");
  assertRegex(body, /read_balance\(&env,&owner\)/, "withdraw must read the balance of `owner`");
  assertRegex(body, /write_balance\(&env,&owner,balance-amount\)/, "withdraw must write balance - amount for `owner`");
  assertRegex(
    body,
    /\.transfer\(&env\.current_contract_address\(\),&to,&amount\)/,
    "withdraw must send exactly `amount` from the vault to `to`"
  );
  const writeAt = body.search(/write_balance\(/);
  const sendAt = body.search(/\.transfer\(/);
  assert(writeAt < sendAt, "Lower the balance before sending the tokens out");
  assertEq(count(body, /write_balance\(/g), 1, "withdraw must change exactly one balance");
  assertEq(count(body, /\.transfer\(/g), 1, "withdraw must send tokens exactly once");
}

export function testHiddenRestOfTheContractUnchanged(ws: ContractWorkspace): void {
  const src = load(ws);
  const deposit = squash(fnBody(src, "deposit"));
  assertRegex(deposit, /^from\.require_auth\(\);/, "deposit must still start with from.require_auth()");
  assertRegex(
    deposit,
    /\.transfer\(&from,&env\.current_contract_address\(\),&amount\)/,
    "deposit must still pull the tokens from `from` into the vault"
  );
  const view = squash(fnBody(src, "balance"));
  assert(!/require_auth/.test(view), "balance is a public read and must not require a signature");
  assert(!/\.set\(|write_balance\(|\.remove\(/.test(view), "balance must not change storage");
  const init = squash(fnBody(src, "initialize"));
  assertRegex(init, /\.has\(&DataKey::Token\)/, "initialize must still refuse to run twice");
  assertEq(count(squash(src), /pubfn/g), 4, "Do not add or remove public functions");
}
