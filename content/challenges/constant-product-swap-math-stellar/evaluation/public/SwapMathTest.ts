import { assert, assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

/** Returns the text between the braces of `fn <name>(...) { ... }`, or "" when it is missing. */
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

const UNCHECKED_MUL = /[\w)]\s*\*\s*[\w(]/;
const UNCHECKED_ADD = /[\w)]\s*\+\s*[\w(]/;

export function testContractShapeAndNoPlaceholders(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertContains(src, "#[contract]", "Keep the #[contract] attribute on the pool struct");
  assertContains(src, "#[contractimpl]", "Keep the #[contractimpl] attribute on the impl block");
  assert(!/todo!\s*\(/.test(src), "Replace every todo!() placeholder with real code");
  assert(!/unimplemented!\s*\(/.test(src), "Replace unimplemented!() with real code");
  assertRegex(
    src,
    /fn\s+get_amount_out\s*\(\s*amount_in\s*:\s*i128\s*,\s*reserve_in\s*:\s*i128\s*,\s*reserve_out\s*:\s*i128\s*,?\s*\)/,
    "Keep the signature get_amount_out(amount_in: i128, reserve_in: i128, reserve_out: i128)"
  );
  assertRegex(
    src,
    /fn\s+swap\s*\(\s*env\s*:\s*Env\s*,\s*user\s*:\s*Address\s*,\s*buy_a\s*:\s*bool\s*,\s*amount_in\s*:\s*i128\s*,\s*min_out\s*:\s*i128\s*,?\s*\)/,
    "Keep the signature swap(env: Env, user: Address, buy_a: bool, amount_in: i128, min_out: i128)"
  );
}

export function testFeeFormulaUsesCheckedMaths(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = fnBody(src, "get_amount_out");
  assert(body.length > 0, "get_amount_out must have a body");
  assertRegex(src, /\b997\b/, "The 0.3% fee means multiplying the input by 997");
  assertRegex(src, /\b1[_]?000\b/, "The input reserve must be scaled by 1000 in the denominator");
  assert(
    count(body, /checked_mul\s*\(/g) >= 3,
    "get_amount_out needs three checked_mul steps: amount_in*997, that value*reserve_out, and reserve_in*1000"
  );
  assertRegex(body, /checked_add\s*\(/, "Add the two denominator terms with checked_add");
  assertRegex(body, /checked_div\s*\(|[\w)]\s*\/\s*[\w(]/, "Divide the numerator by the denominator");
  assert(!UNCHECKED_MUL.test(body), "Do not use the plain * operator in get_amount_out: use checked_mul");
  assert(!UNCHECKED_ADD.test(body), "Do not use the plain + operator in get_amount_out: use checked_add");
  assertRegex(body, /Error::Overflow/, "Map a failed checked step to Error::Overflow");
}

export function testInputsAndReservesAreValidated(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = fnBody(src, "get_amount_out");
  assertRegex(
    body,
    /amount_in\s*(<=\s*0|<\s*1)\b|\b0\s*>=\s*amount_in|!\s*\(\s*amount_in\s*>\s*0\s*\)/,
    "get_amount_out must reject amount_in <= 0"
  );
  assertRegex(body, /Error::InvalidAmount/, "A zero or negative amount_in must return Error::InvalidAmount");
  assertRegex(
    body,
    /reserve_in\s*(<=\s*0|<\s*1|==\s*0)\b/,
    "get_amount_out must reject an empty input reserve (reserve_in <= 0)"
  );
  assertRegex(
    body,
    /reserve_out\s*(<=\s*0|<\s*1|==\s*0)\b/,
    "get_amount_out must reject an empty output reserve (reserve_out <= 0)"
  );
  assertRegex(body, /Error::EmptyReserves/, "Empty reserves must return Error::EmptyReserves");
}

export function testSwapRequiresAuthAndUpdatesBothReserves(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = fnBody(src, "swap");
  assert(body.length > 0, "swap must have a body");
  assertRegex(body, /\buser\s*\.\s*require_auth\s*\(\s*\)/, "swap must call user.require_auth()");
  assertRegex(body, /get_amount_out\s*\(/, "swap must price the trade with get_amount_out");
  assertRegex(
    body,
    /instance\s*\(\s*\)\s*\.\s*set\s*\(\s*&DataKey::ReserveA\b/,
    "swap must write the new ReserveA to instance storage"
  );
  assertRegex(
    body,
    /instance\s*\(\s*\)\s*\.\s*set\s*\(\s*&DataKey::ReserveB\b/,
    "swap must write the new ReserveB to instance storage"
  );
  assertRegex(body, /Ok\s*\(\s*\w+\s*\)\s*$/, "swap must end by returning Ok(amount_out)");
}

export function testSlippageLimitIsEnforced(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = fnBody(src, "swap");
  assertRegex(
    body,
    /\w+\s*<\s*min_out\b|\bmin_out\s*>\s*\w+/,
    "swap must compare the output amount with min_out"
  );
  assertRegex(body, /Error::SlippageExceeded/, "An output below min_out must return Error::SlippageExceeded");
}
