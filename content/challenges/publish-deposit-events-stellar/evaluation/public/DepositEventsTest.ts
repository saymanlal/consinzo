import { assert, assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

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

export function testDepositRequiresUserAuth(ws: ContractWorkspace): void {
  const src = load(ws);
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertContains(src, "#[contractimpl]", "Keep the #[contractimpl] attribute on the impl block");
  assertRegex(
    src,
    /pub\s+fn\s+deposit\s*\(\s*env\s*:\s*Env\s*,\s*user\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)/,
    "deposit must keep the signature deposit(env: Env, user: Address, amount: i128)"
  );
  const body = fnBody(src, "deposit");
  assert(body.length > 0, "Could not find the body of deposit");
  assertRegex(body, /\buser\s*\.\s*require_auth\s*\(\s*\)/, "deposit must call user.require_auth()");
}

export function testRunningTotalInInstanceStorage(ws: ContractWorkspace): void {
  const src = load(ws);
  const dep = compact(fnBody(src, "deposit"));
  assertRegex(
    dep,
    /instance\(\)\.get(::<[^>]*>)?\(&TOTAL\)/,
    "deposit must read the running total with env.storage().instance().get(&TOTAL)"
  );
  assertRegex(dep, /instance\(\)\.set\(&TOTAL,&/, "deposit must save the new total with env.storage().instance().set(&TOTAL, ...)");
  assertRegex(
    dep,
    /\+amount\b|\+=amount\b|amount\+\w|checked_add\(amount\)/,
    "deposit must add amount to the running total"
  );
  const tot = compact(fnBody(src, "total"));
  assertRegex(
    tot,
    /instance\(\)\.get(::<[^>]*>)?\(&TOTAL\)/,
    "total must read TOTAL from instance storage"
  );
  assertRegex(
    tot,
    /\.unwrap_or\(0(_?i128)?\)|\.unwrap_or_default\(\)/,
    "total must return 0 when nothing was deposited yet, for example with .unwrap_or(0)"
  );
}

/** Splits the arguments of the first `.publish(...)` call at top-level commas. */
function publishArgs(body: string): string[] {
  const at = body.indexOf(".publish(");
  if (at < 0) return [];
  const args: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = at + ".publish(".length; i < body.length; i++) {
    const ch = body[i];
    if (ch === "(" || ch === "[" || ch === "{") depth++;
    if (ch === ")" || ch === "]" || ch === "}") {
      if (depth === 0) {
        if (current.length > 0) args.push(current);
        return args;
      }
      depth--;
    }
    if (ch === "," && depth === 0) {
      args.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  return [];
}

export function testDepositEventHasTopicsAndAmount(ws: ContractWorkspace): void {
  const dep = compact(fnBody(load(ws), "deposit"));
  assertRegex(dep, /\.events\(\)\.publish\(/, "deposit must call env.events().publish(topics, data)");
  const args = publishArgs(dep);
  assert(args.length === 2, "publish takes exactly two arguments: a topics tuple and the data");
  const topics = args[0];
  assert(
    topics.startsWith("(") && topics.endsWith(")"),
    "The first argument of publish must be a tuple of topics written in parentheses"
  );
  assertContains(topics, 'symbol_short!("deposit")', 'The topics tuple must contain symbol_short!("deposit")');
  assertRegex(topics, /[(,]&?user(\.clone\(\))?[,)]/, "The topics tuple must contain the user address");
  assert(
    args[1] === "amount" || args[1] === "&amount",
    "The event data must be the deposited amount (not the running total)"
  );
}

export function testNonPositiveAmountRejected(ws: ContractWorkspace): void {
  const body = fnBody(load(ws), "deposit");
  assertRegex(
    body,
    /amount\s*<=\s*0\b|amount\s*<\s*1\b|amount\s*>\s*0\b|amount\s*>=\s*1\b|\b0\s*>=\s*amount\b|\b0\s*<\s*amount\b/,
    "deposit must reject an amount of zero or less"
  );
  assertRegex(body, /panic!\s*\(|assert!\s*\(/, "deposit must panic when the amount is not positive");
}
