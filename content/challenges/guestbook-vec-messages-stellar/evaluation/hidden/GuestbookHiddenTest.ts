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

export function testHiddenChecksRunBeforeTheWrite(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "sign"));
  const auth = body.indexOf("author.require_auth()");
  const push = body.indexOf(".push_back(");
  assert(auth >= 0 && push >= 0, "sign must authorize the author and push the message");
  assert(auth < body.indexOf(".storage()"), "Call author.require_auth() before touching storage");
  for (const msg of ['"emptymessage"', '"messagetoolong"', '"guestbookfull"']) {
    const at = body.indexOf(msg);
    assert(at >= 0, "sign is missing one of the required panic messages");
    assert(at < push, "Every check in sign must run before push_back");
  }
}

export function testHiddenFiftyFirstMessageIsRejected(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "sign"));
  const capConst = /const\s+(\w+)\s*:\s*u32\s*=\s*50\s*;/.exec(src);
  const cap = "(?:" + (capConst ? capConst[1] + "|" : "") + "50)\\b";
  // `len() > 50` only fires at 51 stored entries, so a 51st message would get in.
  assert(
    !new RegExp("len\\(\\)>(?!=)" + cap).test(body) && !new RegExp(cap.replace("\\b", "") + "<(?!=)\\w+\\.len\\(\\)").test(body),
    "With 50 messages stored the next sign must fail: compare with >= MAX_MESSAGES, not >"
  );
  assert(
    new RegExp("len\\(\\)(>=|==|<)" + cap).test(body) || new RegExp(cap.replace("\\b", "") + "(<=|==|>)\\w+\\.len\\(\\)").test(body),
    "sign must stop once the list length has reached MAX_MESSAGES"
  );
}

export function testHiddenSixtyFourByteMessageIsAccepted(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "sign"));
  const lenConst = /const\s+(\w+)\s*:\s*u32\s*=\s*64\s*;/.exec(src);
  const max = "(?:" + (lenConst ? lenConst[1] + "|" : "") + "64)\\b";
  // `message.len() >= 64` would reject a message of exactly 64 bytes.
  assert(
    !new RegExp("message\\.len\\(\\)>=" + max).test(body),
    "A message of exactly 64 bytes is valid: reject only when message.len() > MAX_MESSAGE_LEN"
  );
  assert(
    new RegExp("message\\.len\\(\\)(>|<=)" + max).test(body) || /message\.len\(\)(>=|<)65\b/.test(body),
    "sign must reject messages longer than 64 bytes"
  );
}

export function testHiddenReadsNeverPanicOrWrite(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const getBody = squash(fnBody(src, "get"));
  const countBody = squash(fnBody(src, "count"));
  assert(getBody.length > 0 && countBody.length > 0, "count and get must be implemented");
  assert(
    !/\.unwrap\(\)|\.expect\(|get_unchecked|panic!/.test(getBody),
    "get must return None for an out-of-range index instead of panicking"
  );
  assert(/unwrap_or/.test(getBody) || /None/.test(getBody), "get must handle a guestbook that was never signed");
  assert(/unwrap_or|None/.test(countBody), "count must return 0 when no message was ever stored");
  assert(!/\.set\(|\.push_back\(|\.remove\(/.test(getBody + countBody), "count and get are read-only and must not change the list");
}
