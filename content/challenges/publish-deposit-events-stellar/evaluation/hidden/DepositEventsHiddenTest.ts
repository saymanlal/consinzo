import { assert, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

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

export function testHiddenNothingPublishedOrSavedBeforeTheChecks(ws: ContractWorkspace): void {
  const dep = compact(fnBody(load(ws), "deposit"));
  const guardAt = dep.search(/amount<=0\b|amount<1\b|amount>0\b|amount>=1\b|\b0>=amount\b|\b0<amount\b/);
  const authAt = dep.search(/user\.require_auth\(\)/);
  const setAt = dep.search(/\.set\(/);
  const publishAt = dep.search(/\.publish\(/);
  assert(guardAt >= 0, "deposit must reject an amount of zero or less");
  assert(authAt >= 0, "deposit must call user.require_auth()");
  assert(setAt >= 0 && publishAt >= 0, "deposit must both save the total and publish an event");
  assert(guardAt < publishAt, "Check the amount before publishing, so a rejected deposit publishes nothing");
  assert(guardAt < setAt, "Check the amount before saving the new total");
  assert(authAt < setAt && authAt < publishAt, "Call user.require_auth() before saving or publishing");
}

export function testHiddenExactlyOneEventPerDeposit(ws: ContractWorkspace): void {
  const src = load(ws);
  const dep = compact(fnBody(src, "deposit"));
  const count = (dep.match(/\.publish\(/g) ?? []).length;
  assert(count === 1, "deposit must publish exactly one event");
  assert(
    !/amount<0\b|amount>=0\b/.test(dep),
    "A deposit of exactly zero must be rejected, not only negative amounts"
  );
}

export function testHiddenTotalIsAReadOnlyView(ws: ContractWorkspace): void {
  const src = load(ws);
  const tot = compact(fnBody(src, "total"));
  assert(tot.length > 0, "Could not find the body of total");
  assert(!/\.publish\(/.test(tot), "total must not publish events");
  assert(!/require_auth/.test(tot), "total is a public read and must not require authorisation");
  assert(!/\.set\(|\.remove\(/.test(tot), "total must not change storage");
  assert(
    !/persistent\(\)|temporary\(\)/.test(compact(src)),
    "The running total belongs in instance storage"
  );
}
