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

const HAS_ADMIN = "env\\.storage\\(\\)\\.instance\\(\\)\\.has\\(&DataKey::Admin\\)";

export function testHiddenGuardRunsBeforeEveryWrite(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  const guardAt = body.search(/\.has\(&DataKey::Admin\)/);
  const panicAt = body.search(/"alreadyinitialized"/);
  const firstWrite = body.search(/\.set\(|\.remove\(/);
  assert(guardAt >= 0 && panicAt >= 0, "initialize needs the has(&DataKey::Admin) guard with the \"already initialized\" panic");
  assert(firstWrite >= 0, "initialize must still write the admin and the fee");
  assert(guardAt < firstWrite, "The guard must run before the first storage write in initialize");
  assert(panicAt < firstWrite, "The \"already initialized\" panic must come before the first storage write in initialize");
}

export function testHiddenGuardIsTheRightWayRound(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "initialize"));
  assert(
    !new RegExp("if!" + HAS_ADMIN + "\\{[^}]*panic").test(body),
    "The guard is reversed: panic when an admin IS already stored"
  );
  assert(
    !new RegExp("assert!\\(" + HAS_ADMIN).test(body),
    "The guard is reversed: assert that NO admin is stored yet"
  );
  assertRegex(
    body,
    new RegExp(
      "if" + HAS_ADMIN + "\\{panic(_with_error)?!\\(\"alreadyinitialized\"\\)" +
        "|assert!\\(!" + HAS_ADMIN + ",\"alreadyinitialized\"\\)"
    ),
    "Use `if env.storage().instance().has(&DataKey::Admin) { panic!(\"already initialized\") }` or the matching assert!"
  );
}

export function testHiddenGuardCannotBeBypassed(ws: ContractWorkspace): void {
  const src = squash(load(ws));
  assert(!/\.remove\(&DataKey::Admin\)/.test(src), "The admin must never be removed: that would re-open initialize");
  assert(!/\.persistent\(\)|\.temporary\(\)/.test(src), "Keep the admin and the fee in instance storage");
  assertEq(
    count(src, /\.set\(&DataKey::Admin,/g),
    2,
    "DataKey::Admin may be written in exactly two places: initialize and set_admin"
  );
  const init = squash(fnBody(load(ws), "initialize"));
  assertEq(count(init, /\.set\(&DataKey::Admin,/g), 1, "initialize must write the admin exactly once");
  assertRegex(init, /iffee_bps>MAX_FEE_BPS\{panic!\("feetoohigh"\)/, "initialize must still reject a fee above MAX_FEE_BPS");
  assertRegex(load(ws), /const\s+MAX_FEE_BPS\s*:\s*u32\s*=\s*1_?000\s*;/, "MAX_FEE_BPS must stay at 1000");
}

export function testHiddenAdminHandoverStillProtected(ws: ContractWorkspace): void {
  const src = load(ws);
  const setAdmin = squash(fnBody(src, "set_admin"));
  assert(setAdmin.length > 0, "set_admin must stay: it is the legitimate way to hand over the admin role");
  const authAt = setAdmin.search(/;admin\.require_auth\(\)/);
  const writeAt = setAdmin.search(/\.set\(&DataKey::Admin,&new_admin\)/);
  assertRegex(setAdmin, /letadmin(:Address)?=read_admin\(&env\)/, "set_admin must load the current admin from storage");
  assert(authAt >= 0 && writeAt > authAt, "set_admin must require the current admin's signature before writing the new admin");
  const setFee = squash(fnBody(src, "set_fee_bps"));
  assertRegex(setFee, /read_admin\(&env\)/, "set_fee_bps must still load the admin from storage");
  assertRegex(setFee, /admin\.require_auth\(\)/, "set_fee_bps must still require the admin's signature");
  const view = squash(fnBody(src, "admin"));
  assert(!/unwrap_or|\.set\(/.test(view), "admin() must only read, and must not invent a default address");
  assertEq(count(squash(src), /pubfn/g), 5, "Do not add or remove public functions");
}
