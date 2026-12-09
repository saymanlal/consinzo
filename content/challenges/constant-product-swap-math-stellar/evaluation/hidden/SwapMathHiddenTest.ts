import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

function fnBody(src: string, name: string): string {
  const m = new RegExp("\\bfn\\s+" + name + "\\s*\\(").exec(src);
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

function count(haystack: string, pattern: RegExp): number {
  const found = haystack.match(pattern);
  return found ? found.length : 0;
}

function firstIndex(haystack: string, pattern: RegExp): number {
  const m = pattern.exec(haystack);
  return m ? m.index : -1;
}

export function testHiddenSlippageCheckRunsBeforeAnyWrite(ws: ContractWorkspace): void {
  const body = fnBody(stripComments(ws.readSource("src/lib.rs")), "swap");
  const slippage = firstIndex(body, /Error::SlippageExceeded/);
  const firstWrite = firstIndex(body, /\.\s*set\s*\(/);
  assert(slippage >= 0, "swap must return Error::SlippageExceeded when the output is too small");
  assert(firstWrite >= 0, "swap must write the new reserves");
  assert(
    slippage < firstWrite,
    "Check min_out before writing reserves, so a rejected trade leaves the pool unchanged"
  );
}

export function testHiddenAuthComesFirst(ws: ContractWorkspace): void {
  const body = fnBody(stripComments(ws.readSource("src/lib.rs")), "swap");
  const auth = firstIndex(body, /\buser\s*\.\s*require_auth\s*\(\s*\)/);
  const firstWrite = firstIndex(body, /\.\s*set\s*\(/);
  const pricing = firstIndex(body, /get_amount_out\s*\(/);
  assert(auth >= 0, "swap must call user.require_auth()");
  assert(auth < pricing, "Ask for the user's auth before pricing the trade");
  assert(auth < firstWrite, "Ask for the user's auth before any storage write");
}

export function testHiddenProductNeverDecreases(ws: ContractWorkspace): void {
  const body = fnBody(stripComments(ws.readSource("src/lib.rs")), "swap");
  assert(
    count(body, /checked_mul\s*\(/g) >= 2,
    "swap must compute the reserve product before and after the trade with checked_mul"
  );
  assertRegex(
    body,
    /Error::InvariantViolated/,
    "swap must return Error::InvariantViolated if the product of reserves went down"
  );
  const invariant = firstIndex(body, /Error::InvariantViolated/);
  const firstWrite = firstIndex(body, /\.\s*set\s*\(/);
  assert(invariant < firstWrite, "Check the x*y=k rule before writing the new reserves");
}

export function testHiddenSwapDirectionAndCheckedReserveUpdates(ws: ContractWorkspace): void {
  const body = fnBody(stripComments(ws.readSource("src/lib.rs")), "swap");
  assertRegex(body, /\b(if|match)\s+!?\s*buy_a\b/, "swap must pick the input and output reserve from buy_a");
  assertRegex(body, /checked_add\s*\(/, "Grow the input reserve with checked_add");
  assertRegex(body, /checked_sub\s*\(/, "Shrink the output reserve with checked_sub");
  assert(!/[\w)]\s*\*\s*[\w(]/.test(body), "Do not use the plain * operator in swap: use checked_mul");
  assert(!/[\w)]\s*\+\s*[\w(]/.test(body), "Do not use the plain + operator in swap: use checked_add");
  assert(!/[\w)]\s*-\s*[\w(]/.test(body), "Do not use the plain - operator in swap: use checked_sub");
  assert(!/[\w)]\s*[+\-*]=/.test(body), "Do not use +=, -= or *= in swap: use the checked_ methods");
}

export function testHiddenRoundingFavoursThePool(ws: ContractWorkspace): void {
  const body = fnBody(stripComments(ws.readSource("src/lib.rs")), "get_amount_out");
  assert(
    !/checked_add\s*\(\s*1\s*\)/.test(body),
    "Do not round the output up by adding 1: integer division already rounds down in the pool's favour"
  );
  assert(!/\bas\s+f(32|64)\b/.test(body), "Do not use floating point for token maths");
  assertRegex(
    body,
    /checked_mul\s*\(\s*997\s*\)|997\w*\s*\.\s*checked_mul|checked_mul\s*\(\s*[A-Z_]+\s*\)/,
    "Apply the fee by multiplying with 997 (or a named constant) through checked_mul"
  );
}
