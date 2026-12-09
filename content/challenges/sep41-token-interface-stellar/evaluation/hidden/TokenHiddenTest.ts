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

const AUTH = /\.require_auth(_for_args)?\(/g;

function firstMutation(body: string): number {
  return body.search(/spend_balance\(|receive_balance\(|spend_allowance\(|write_allowance\(|write_balance\(|\.set\(|\.publish\(/);
}

function checkGuards(body: string, fn: string, signer: string): void {
  const authAt = body.search(new RegExp("(^|[;{}])" + signer + "\\.require_auth\\(\\)"));
  const amountAt = body.search(/check_nonnegative\(amount\)/);
  const mutateAt = firstMutation(body);
  assert(authAt >= 0, fn + " must call " + signer + ".require_auth()");
  assertEq(count(body, AUTH), 1, fn + " must require exactly one signature, from `" + signer + "`");
  assert(amountAt >= 0, fn + " must reject negative amounts with check_nonnegative(amount)");
  assert(mutateAt >= 0, fn + " must change state");
  assert(authAt < mutateAt, fn + ": " + signer + ".require_auth() must come before any state change or event");
  assert(amountAt < mutateAt, fn + ": check_nonnegative(amount) must come before any state change or event");
}

export function testHiddenRightAddressSignsEachCall(ws: ContractWorkspace): void {
  const src = load(ws);
  checkGuards(squash(fnBody(src, "approve")), "approve", "from");
  checkGuards(squash(fnBody(src, "transfer")), "transfer", "from");
  checkGuards(squash(fnBody(src, "burn")), "burn", "from");
  checkGuards(squash(fnBody(src, "transfer_from")), "transfer_from", "spender");
  checkGuards(squash(fnBody(src, "burn_from")), "burn_from", "spender");
}

export function testHiddenDelegatedCallsSpendTheAllowanceFirst(ws: ContractWorkspace): void {
  const src = load(ws);
  for (const fn of ["transfer_from", "burn_from"]) {
    const body = squash(fnBody(src, fn));
    const allowanceAt = body.search(/spend_allowance\(&env,&from,&spender,amount\)/);
    const balanceAt = body.search(/spend_balance\(&env,&from,amount\)/);
    assert(allowanceAt >= 0, fn + " must call spend_allowance(&env, &from, &spender, amount)");
    assert(balanceAt >= 0, fn + " must call spend_balance(&env, &from, amount)");
    assert(allowanceAt < balanceAt, fn + " must reduce the allowance before it touches the balance");
    assertEq(count(body, /spend_allowance\(/g), 1, fn + " must spend the allowance exactly once");
    assertEq(count(body, /spend_balance\(/g), 1, fn + " must debit `from` exactly once");
  }
  for (const fn of ["transfer", "burn", "approve"]) {
    assert(!/spend_allowance\(/.test(squash(fnBody(src, fn))), fn + " is a direct call by the owner and must not touch an allowance");
  }
}

export function testHiddenSpendAllowanceIsCorrect(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "spend_allowance"));
  assertRegex(body, /let(mut)?allowance(:AllowanceValue)?=read_allowance\(env,from,spender\)/, "spend_allowance must load the allowance with read_allowance(env, from, spender)");
  assertRegex(
    body,
    /ifallowance\.amount<amount\{panic!\("insufficientallowance"\)|ifamount>allowance\.amount\{panic!\("insufficientallowance"\)/,
    "spend_allowance must panic with \"insufficient allowance\" when allowance.amount < amount"
  );
  assert(!/allowance\.amount<=amount/.test(body), "Spending the whole allowance is allowed: compare with < and not <=");
  assertRegex(
    body,
    /write_allowance\(env,from,spender,allowance\.amount-amount,allowance\.expiration_ledger,?\)/,
    "spend_allowance must store allowance.amount - amount and keep allowance.expiration_ledger"
  );
  const checkAt = body.search(/"insufficientallowance"/);
  const writeAt = body.search(/write_allowance\(/);
  assert(checkAt < writeAt, "Check the allowance before writing the reduced value");
  assert(!/require_auth/.test(body), "spend_allowance is a helper and must not ask for signatures");
}

export function testHiddenBalancesMoveExactlyOnce(ws: ContractWorkspace): void {
  const src = load(ws);
  for (const fn of ["transfer", "transfer_from"]) {
    const body = squash(fnBody(src, fn));
    const debitAt = body.search(/spend_balance\(&env,&from,amount\)/);
    const creditAt = body.search(/receive_balance\(&env,&to,amount\)/);
    assert(debitAt >= 0 && creditAt >= 0, fn + " must debit `from` and credit `to`");
    assert(debitAt < creditAt, fn + " must debit the sender before crediting the receiver");
    assertEq(count(body, /spend_balance\(/g), 1, fn + " must debit exactly once");
    assertEq(count(body, /receive_balance\(/g), 1, fn + " must credit exactly once");
  }
  for (const fn of ["burn", "burn_from"]) {
    const body = squash(fnBody(src, fn));
    assert(!/receive_balance\(/.test(body), fn + " destroys tokens and must not credit anyone");
    assertEq(count(body, /spend_balance\(&env,&from,amount\)/g), 1, fn + " must debit `from` exactly once");
  }
  const approve = squash(fnBody(src, "approve"));
  assert(!/spend_balance\(|receive_balance\(|write_balance\(/.test(approve), "approve must not move any balance");
}

export function testHiddenStandardEvents(ws: ContractWorkspace): void {
  const src = load(ws);
  for (const fn of ["transfer", "transfer_from"]) {
    assertRegex(
      squash(fnBody(src, fn)),
      /env\.events\(\)\.publish\(\(symbol_short!\("transfer"\),from(\.clone\(\))?,to(\.clone\(\))?,?\),amount,?\)/,
      fn + " must publish topics (symbol_short!(\"transfer\"), from, to) with data amount"
    );
  }
  for (const fn of ["burn", "burn_from"]) {
    assertRegex(
      squash(fnBody(src, fn)),
      /env\.events\(\)\.publish\(\(symbol_short!\("burn"\),from(\.clone\(\))?,?\),amount,?\)/,
      fn + " must publish topics (symbol_short!(\"burn\"), from) with data amount"
    );
  }
  assertRegex(
    squash(fnBody(src, "approve")),
    /env\.events\(\)\.publish\(\(symbol_short!\("approve"\),from(\.clone\(\))?,spender(\.clone\(\))?,?\),\(amount,expiration_ledger,?\),?\)/,
    "approve must publish topics (symbol_short!(\"approve\"), from, spender) with data (amount, expiration_ledger)"
  );
  for (const fn of ["approve", "transfer", "transfer_from", "burn", "burn_from"]) {
    const body = squash(fnBody(src, fn));
    assertEq(count(body, /\.publish\(/g), 1, fn + " must publish exactly one event");
    const last = Math.max(body.lastIndexOf("spend_balance("), body.lastIndexOf("receive_balance("), body.lastIndexOf("write_allowance("));
    assert(body.search(/\.publish\(/) > last, fn + " must publish its event after the state change");
  }
}

export function testHiddenViewsAndProvidedCodeUntouched(ws: ContractWorkspace): void {
  const src = load(ws);
  for (const fn of ["balance", "allowance", "decimals", "name", "symbol"]) {
    const body = squash(fnBody(src, fn));
    assert(!/require_auth/.test(body), fn + " is a public read and must not require a signature");
    assert(!/\.set\(|write_balance\(|write_allowance\(|\.publish\(/.test(body), fn + " must not change state or publish events");
  }
  assertRegex(squash(fnBody(src, "check_nonnegative")), /ifamount<0\{panic!\(/, "check_nonnegative must still reject negative amounts");
  assertRegex(squash(fnBody(src, "spend_balance")), /ifbalance<amount\{panic!\("insufficientbalance"\)/, "spend_balance must still panic with \"insufficient balance\"");
  assertRegex(
    squash(fnBody(src, "read_allowance")),
    /allowance\.expiration_ledger>=env\.ledger\(\)\.sequence\(\)/,
    "read_allowance must still treat expired allowances as 0"
  );
  assertRegex(
    squash(fnBody(src, "write_allowance")),
    /ifamount>0&&expiration_ledger<env\.ledger\(\)\.sequence\(\)\{panic!\(/,
    "write_allowance must still reject an expiration ledger in the past"
  );
  const mint = squash(fnBody(src, "mint"));
  assertRegex(mint, /admin\.require_auth\(\)/, "mint must stay admin-only");
}
