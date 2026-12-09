import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

function clean(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs")).replace(/\s+\./g, ".");
}

function fnBody(src: string, name: string): string {
  const m = new RegExp("fn\\s+" + name + "\\s*\\(").exec(src);
  if (!m) return "";
  const open = src.indexOf("{", m.index);
  if (open < 0) return "";
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src.charAt(i);
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return src.slice(open, i + 1);
    }
  }
  return "";
}

const END = "\\w*(end|deadline|close)\\w*";

export function testHiddenDeadlineBoundaryIsInclusive(ws: ContractWorkspace): void {
  const src = clean(ws);
  const vote = fnBody(src, "vote");
  assertRegex(
    vote,
    new RegExp(">=\\s*&?\\s*" + END + "|" + END + "\\s*<=|<\\s*&?\\s*" + END + "|" + END + "\\s*>[^=]", "i"),
    "vote must be closed when sequence >= end_ledger (load the deadline into a variable named end_ledger)"
  );
  assert(
    !new RegExp("sequence\\s*\\(\\s*\\)\\s*>\\s*&?\\s*" + END, "i").test(vote),
    "sequence > end_ledger still accepts a vote in the closing ledger; use >="
  );
  const winner = fnBody(src, "winner");
  assertRegex(
    winner,
    new RegExp("<\\s*&?\\s*" + END + "|" + END + "\\s*>[^=]|>=\\s*&?\\s*" + END + "|" + END + "\\s*<=", "i"),
    "winner must be unavailable while sequence < end_ledger"
  );
  assert(
    !new RegExp("sequence\\s*\\(\\s*\\)\\s*<=\\s*&?\\s*" + END, "i").test(winner),
    "winner must already work in the ledger equal to end_ledger; use sequence < end_ledger"
  );
}

export function testHiddenTieGoesToLowestIndex(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "winner");
  assertRegex(
    body,
    /[\w)]\s*>\s*\w|\.rev\s*\(\s*\)/,
    "winner must replace the best option only on a strictly greater count so the lowest index wins a tie"
  );
  assert(
    !/count\w*\s*>=\s*\w*(best|max|top)\w*/i.test(body) || /\.rev\s*\(\s*\)/.test(body),
    "Using >= while walking upwards makes the highest index win a tie"
  );
}

export function testHiddenVoteOrderOfChecks(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "vote");
  const auth = body.search(/voter\.require_auth\s*\(/);
  const firstStorage = body.search(/\.storage\s*\(/);
  assert(auth >= 0 && firstStorage >= 0 && auth < firstStorage, "voter.require_auth() must run before any storage access");
  const dup = body.indexOf("Error::AlreadyVoted");
  const firstWrite = body.search(/\.set\s*\(/);
  assert(dup >= 0 && firstWrite >= 0 && dup < firstWrite, "The AlreadyVoted check must come before any storage write");
  const range = body.indexOf("Error::InvalidOption");
  assert(range >= 0 && range < firstWrite, "The InvalidOption check must come before any storage write");
}

export function testHiddenCreateGuards(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "create");
  assertRegex(body, /admin\.require_auth\s*\(\s*\)/, "create must call admin.require_auth()");
  assertRegex(body, /\.has\s*\(/, "create must check whether the poll already exists");
  assertRegex(body, /Error::AlreadyInitialized/, "A second create must fail with Error::AlreadyInitialized");
  assertRegex(body, /DataKey::Options/, "create must store the option count");
  assertRegex(body, /DataKey::EndLedger/, "create must store the end ledger");
  assertRegex(body, /Error::NoOptions/, "create must reject a poll with zero options");
}
