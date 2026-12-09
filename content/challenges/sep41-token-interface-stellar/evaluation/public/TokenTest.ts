import { assert, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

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

const SIGNATURES: Array<[string, RegExp]> = [
  ["allowance(env: Env, from: Address, spender: Address) -> i128", /pubfnallowance\(env:Env,from:Address,spender:Address,?\)->i128/],
  [
    "approve(env: Env, from: Address, spender: Address, amount: i128, expiration_ledger: u32)",
    /pubfnapprove\(env:Env,from:Address,spender:Address,amount:i128,expiration_ledger:u32,?\)\{/,
  ],
  ["balance(env: Env, id: Address) -> i128", /pubfnbalance\(env:Env,id:Address,?\)->i128/],
  ["transfer(env: Env, from: Address, to: Address, amount: i128)", /pubfntransfer\(env:Env,from:Address,to:Address,amount:i128,?\)\{/],
  [
    "transfer_from(env: Env, spender: Address, from: Address, to: Address, amount: i128)",
    /pubfntransfer_from\(env:Env,spender:Address,from:Address,to:Address,amount:i128,?\)\{/,
  ],
  ["burn(env: Env, from: Address, amount: i128)", /pubfnburn\(env:Env,from:Address,amount:i128,?\)\{/],
  ["burn_from(env: Env, spender: Address, from: Address, amount: i128)", /pubfnburn_from\(env:Env,spender:Address,from:Address,amount:i128,?\)\{/],
  ["decimals(env: Env) -> u32", /pubfndecimals\(env:Env,?\)->u32/],
  ["name(env: Env) -> String", /pubfnname\(env:Env,?\)->String/],
  ["symbol(env: Env) -> String", /pubfnsymbol\(env:Env,?\)->String/],
];

export function testImplementsTheSep41Interface(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(src, /#\[contract\]/, "Missing #[contract] attribute on the contract struct");
  assertRegex(src, /#\[contractimpl\]/, "Missing #[contractimpl] attribute on the impl block");
  const flat = squash(src);
  for (const [label, pattern] of SIGNATURES) {
    assert(pattern.test(flat), "SEP-41 function missing or changed: " + label);
  }
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "Remove every todo!() placeholder");
}

export function testReadFunctions(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(squash(fnBody(src, "balance")), /read_balance\(&env,&id\)/, "balance must return read_balance(&env, &id)");
  assertRegex(
    squash(fnBody(src, "allowance")),
    /read_allowance\(&env,&from,&spender\)\.amount/,
    "allowance must return read_allowance(&env, &from, &spender).amount"
  );
}

export function testTransferMovesTokens(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "transfer"));
  assert(body.length > 0, "transfer is missing or empty");
  assertRegex(body, /from\.require_auth\(\)/, "transfer must call from.require_auth()");
  assertRegex(body, /spend_balance\(&env,&from,amount\)/, "transfer must take the tokens with spend_balance(&env, &from, amount)");
  assertRegex(body, /receive_balance\(&env,&to,amount\)/, "transfer must credit the receiver with receive_balance(&env, &to, amount)");
  assertRegex(body, /symbol_short!\("transfer"\)/, "transfer must publish a \"transfer\" event");
}

export function testApproveStoresAnAllowance(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "approve"));
  assert(body.length > 0, "approve is missing or empty");
  assertRegex(body, /from\.require_auth\(\)/, "approve must call from.require_auth()");
  assertRegex(
    body,
    /write_allowance\(&env,&from,&spender,amount,expiration_ledger\)/,
    "approve must store the allowance with write_allowance(&env, &from, &spender, amount, expiration_ledger)"
  );
  assertRegex(body, /symbol_short!\("approve"\)/, "approve must publish an \"approve\" event");
}

export function testTransferFromUsesTheAllowance(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = squash(fnBody(src, "transfer_from"));
  assert(body.length > 0, "transfer_from is missing or empty");
  assertRegex(body, /\.require_auth\(\)/, "transfer_from must require a signature");
  assertRegex(body, /spend_allowance\(&env,&from,&spender,amount\)/, "transfer_from must call spend_allowance(&env, &from, &spender, amount)");
  assertRegex(body, /spend_balance\(&env,&from,amount\)/, "transfer_from must take the tokens from `from`");
  assertRegex(body, /receive_balance\(&env,&to,amount\)/, "transfer_from must credit `to`");
  const helper = squash(fnBody(src, "spend_allowance"));
  assertRegex(helper, /read_allowance\(env,from,spender\)/, "spend_allowance must load the allowance with read_allowance(env, from, spender)");
  assertRegex(helper, /"insufficientallowance"/, "spend_allowance must panic with \"insufficient allowance\"");
}

export function testBurnDestroysTokens(ws: ContractWorkspace): void {
  const src = load(ws);
  const burn = squash(fnBody(src, "burn"));
  assertRegex(burn, /from\.require_auth\(\)/, "burn must call from.require_auth()");
  assertRegex(burn, /spend_balance\(&env,&from,amount\)/, "burn must remove the tokens with spend_balance(&env, &from, amount)");
  assertRegex(burn, /symbol_short!\("burn"\)/, "burn must publish a \"burn\" event");
  const burnFrom = squash(fnBody(src, "burn_from"));
  assertRegex(burnFrom, /spend_allowance\(&env,&from,&spender,amount\)/, "burn_from must call spend_allowance(&env, &from, &spender, amount)");
  assertRegex(burnFrom, /spend_balance\(&env,&from,amount\)/, "burn_from must remove the tokens from `from`");
}
