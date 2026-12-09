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

const POSITIVE_GUARD = /amount\s*<=\s*0\b|amount\s*<\s*1\b|amount\s*>\s*0\b|amount\s*>=\s*1\b|\b0\s*>=\s*amount\b|\b0\s*<\s*amount\b/;

export function testHiddenMintRejectsNonPositiveAmount(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "mint");
  assertRegex(body, POSITIVE_GUARD, "mint must reject an amount of zero or less");
  assert(
    !/amount\s*<\s*0\b|amount\s*>=\s*0\b/.test(body),
    "An amount of exactly zero must be rejected in mint too"
  );
}

export function testHiddenAuthIsTheFirstThingTransferDoes(ws: ContractWorkspace): void {
  const c = compact(fnBody(load(ws), "transfer"));
  const authAt = c.search(/from\.require_auth\(\)/);
  assert(authAt >= 0, "transfer must call from.require_auth()");
  const firstWrite = c.search(/\.set\(|write_\w+\(|set_\w+\(|\+=amount|-=amount/);
  assert(firstWrite < 0 || authAt < firstWrite, "Call from.require_auth() before changing any balance");
  const insufficientAt = c.search(/"insufficientbalance"/);
  const subAt = c.search(/-amount\b|-=amount\b|checked_sub\(amount\)/);
  assert(insufficientAt >= 0 && subAt >= 0, "transfer needs the balance check and the subtraction");
  assert(insufficientAt < subAt, "Check for insufficient balance before subtracting from the sender");
}

export function testHiddenZeroTransferRejectedAndFullBalanceAllowed(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "transfer");
  assert(
    !/amount\s*<\s*0\b|amount\s*>=\s*0\b/.test(body),
    "An amount of exactly zero must be rejected in transfer"
  );
  assert(
    !/[\w)]\s*<=\s*amount\b|\bamount\s*>=\s*[A-Za-z_]/.test(body),
    "Sending the whole balance must be allowed: reject only when balance < amount"
  );
}

export function testHiddenNoInstanceOrTemporaryBalances(ws: ContractWorkspace): void {
  const c = compact(load(ws));
  assert(
    !/instance\(\)\.(set|get)|temporary\(\)\.(set|get)/.test(c),
    "Balances must be kept in persistent storage only, not instance or temporary storage"
  );
  const balanceBody = compact(fnBody(load(ws), "balance"));
  assert(balanceBody.length > 0, "Could not find the body of balance");
  assert(!/require_auth|\.set\(/.test(balanceBody), "balance is a public read: no authorisation and no writes");
}
