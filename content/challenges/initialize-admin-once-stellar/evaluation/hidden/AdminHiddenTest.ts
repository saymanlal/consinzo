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

export function testHiddenGuardPanicsWhenAdminExists(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  assert(
    !/if!env\.storage\(\)\.instance\(\)\.has\(&ADMIN_KEY\)\{[^}]*panic/.test(body),
    "The guard is reversed: panic when an admin IS already stored"
  );
  assert(
    !/assert!\(env\.storage\(\)\.instance\(\)\.has\(&ADMIN_KEY\)/.test(body),
    "The guard is reversed: assert that NO admin is stored yet"
  );
  assertRegex(
    body,
    /if[^{;]*\{[^}]*panic(_with_error)?!\(|assert!\(!/,
    "initialize must stop with a panic when an admin is already stored"
  );
  const guardAt = body.search(/panic(_with_error)?!\(|assert!\(/);
  const writeAt = body.search(/\.set\(&ADMIN_KEY,/);
  assert(guardAt >= 0 && guardAt < writeAt, "The already-initialized guard must run before the admin is saved");
}

export function testHiddenAdminIsWrittenInOnePlaceOnly(ws: ContractWorkspace): void {
  const src = squash(load(ws));
  assertEq(count(src, /\.set\(&ADMIN_KEY,/g), 1, "ADMIN_KEY must be written exactly once, inside initialize");
  assert(!/\.remove\(&ADMIN_KEY\)/.test(src), "The admin must never be removed: that would allow a second initialize");
  assert(!/\.persistent\(\)|\.temporary\(\)/.test(src), "Use instance storage only");
  assertRegex(squash(fnBody(load(ws), "initialize")), /\.set\(&ADMIN_KEY,&admin\)/, "The single write must be in initialize");
}

export function testHiddenGetAdminHasNoFallback(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_admin"));
  assert(!/\.unwrap_or\(|\.unwrap_or_default\(/.test(body), "get_admin must not return a default address");
  assert(!/\.unwrap_or_else\(/.test(body) || /panic/.test(body), "get_admin must not return a default address");
  assert(!/\.set\(|\.remove\(/.test(body), "get_admin must only read");
}
