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

function squash(s: string): string {
  return s.replace(/\s+/g, "");
}

export function testHiddenAuthComesBeforeAnyStorageAccess(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "check_in"));
  const auth = body.indexOf("user.require_auth()");
  const storage = body.indexOf(".storage()");
  assert(auth >= 0, "check_in must call user.require_auth()");
  assert(storage >= 0, "check_in must use contract storage");
  assert(auth < storage, "Call user.require_auth() before reading or writing storage");
}

export function testHiddenCooldownIsCheckedBeforeWriting(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "check_in"));
  const guard = body.indexOf('"tooearly"');
  const firstWrite = body.indexOf(".set(");
  assert(guard >= 0, 'check_in must panic with "too early"');
  assert(firstWrite >= 0, "check_in must save its state");
  assert(guard < firstWrite, "Check the cooldown before writing the new count or timestamp");
}

export function testHiddenCheckInAtExactlyOneDayIsAllowed(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "check_in"));
  const constName = /const\s+(\w+)\s*:\s*u64\s*=\s*(?:86_?400|24\s*\*\s*60\s*\*\s*60)/.exec(src);
  const day = "(?:" + (constName ? constName[1] + "|" : "") + "86_?400|24\\*60\\*60)";
  // `now <= last + DAY` or `now - last <= DAY` as the rejection rule blocks the exact boundary.
  const lessOrEqual = new RegExp("<=[\\w+\\-.()]*" + day);
  // `now > last + DAY` or `now - last > DAY` as the success rule has the same off-by-one bug.
  const strictlyGreater = new RegExp("(?<![=\\-])>(?!=)[\\w+\\-.()]*" + day);
  assert(
    !lessOrEqual.test(body) && !strictlyGreater.test(body),
    "A check-in exactly 86,400 seconds after the last one must succeed: reject only while now < last + DAY_IN_SECONDS"
  );
}

export function testHiddenStreakIsReadOnly(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "streak"));
  assert(body.length > 0, "Could not find the body of streak");
  assert(!body.includes(".set("), "streak must not write to storage");
  assert(!body.includes(".remove("), "streak must not delete storage entries");
  assert(body.includes(".persistent()"), "streak must read the count from persistent storage");
  assert(!/LastCheckIn/.test(body), "streak returns the number of check-ins, not the last timestamp");
}
