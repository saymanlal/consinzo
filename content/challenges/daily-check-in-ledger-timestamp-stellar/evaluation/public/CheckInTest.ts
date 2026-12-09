import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

/** Returns the text between the braces of `fn <name>(...) { ... }`, or "" if not found. */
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

/** Removes all whitespace so that formatting differences do not matter. */
function squash(s: string): string {
  return s.replace(/\s+/g, "");
}

export function testContractStructure(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assert(src.includes("#[contract]"), "Missing #[contract] attribute on the contract struct");
  assert(src.includes("#[contractimpl]"), "Missing #[contractimpl] attribute on the impl block");
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assert(!/unimplemented!\s*\(/.test(src), "Replace unimplemented!() with real code");
  assertRegex(
    src,
    /pub\s+fn\s+check_in\s*\(\s*env\s*:\s*Env\s*,\s*user\s*:\s*Address\s*,?\s*\)\s*->\s*u32/,
    "Keep the signature: pub fn check_in(env: Env, user: Address) -> u32"
  );
  assertRegex(
    src,
    /pub\s+fn\s+streak\s*\(\s*env\s*:\s*Env\s*,\s*user\s*:\s*Address\s*,?\s*\)\s*->\s*u32/,
    "Keep the signature: pub fn streak(env: Env, user: Address) -> u32"
  );
}

export function testCheckInRequiresAuthAndUsesLedgerClock(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "check_in"));
  assert(body.length > 0, "Could not find the body of check_in");
  assert(body.includes("user.require_auth()"), "check_in must call user.require_auth()");
  assert(
    body.includes("env.ledger().timestamp()"),
    "check_in must read the time with env.ledger().timestamp()"
  );
}

export function testCooldownOfOneDay(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const rawBody = fnBody(src, "check_in");
  const body = squash(rawBody);
  assertRegex(rawBody, /"too early"/, 'check_in must fail with the message "too early" during the cooldown');
  const constName = /const\s+(\w+)\s*:\s*u64\s*=\s*(?:86_?400|24\s*\*\s*60\s*\*\s*60)/.exec(src);
  const usesDay =
    /86_?400|24\*60\*60/.test(body) || (constName !== null && body.includes(constName[1]!));
  assert(usesDay, "check_in must compare against the 86,400 second cooldown (DAY_IN_SECONDS)");
  assert(
    /[<>]/.test(body.replace(/::<[^>]*>/g, "").replace(/->/g, "")) || /checked_sub|saturating_sub/.test(body),
    "check_in must compare the current time with the last check-in time"
  );
}

export function testCountAndTimestampStoredPerUser(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "check_in"));
  assertRegex(
    body,
    /DataKey::LastCheckIn\(&?user(\.clone\(\))?\)/,
    "check_in must use DataKey::LastCheckIn(user) so the timestamp is stored per user"
  );
  assertRegex(
    body,
    /DataKey::Count\(&?user(\.clone\(\))?\)/,
    "check_in must use DataKey::Count(user) so the count is stored per user"
  );
  assert(body.includes(".persistent()"), "Per-user data must live in persistent storage");
  const writes = body.split(".set(").length - 1;
  assert(writes >= 2, "check_in must save both the new count and the current timestamp");
  assert(!body.includes(".instance().set("), "Do not store per-user data in instance storage");
}

export function testStreakReadsTheCount(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "streak"));
  assert(body.length > 0, "Could not find the body of streak");
  assertRegex(
    body,
    /DataKey::Count\(&?user(\.clone\(\))?\)/,
    "streak must read DataKey::Count(user)"
  );
  assertRegex(
    body,
    /unwrap_or\(0\)|unwrap_or_default\(\)|None=>0/,
    "streak must return 0 for a user who never checked in"
  );
}
