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

const LOAD_WITH_DEFAULT = /\.instance\(\)\.get(::<[^>]*>)?\(&MESSAGES\)\.unwrap_or(\(|_else\(\|\|)Vec::new\(&env\)\)/;

export function testContractStructure(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assert(src.includes("#[contract]"), "Missing #[contract] attribute on the contract struct");
  assert(src.includes("#[contractimpl]"), "Missing #[contractimpl] attribute on the impl block");
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assert(!/unimplemented!\s*\(/.test(src), "Replace unimplemented!() with real code");
  assertRegex(
    src,
    /pub\s+fn\s+sign\s*\(\s*env\s*:\s*Env\s*,\s*author\s*:\s*Address\s*,\s*message\s*:\s*String\s*,?\s*\)/,
    "Keep the signature: pub fn sign(env: Env, author: Address, message: String)"
  );
  assertRegex(src, /pub\s+fn\s+count\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/, "Keep the signature: pub fn count(env: Env) -> u32");
  assertRegex(
    src,
    /pub\s+fn\s+get\s*\(\s*env\s*:\s*Env\s*,\s*index\s*:\s*u32\s*,?\s*\)\s*->\s*Option\s*<\s*String\s*>/,
    "Keep the signature: pub fn get(env: Env, index: u32) -> Option<String>"
  );
}

export function testUsesSorobanVecOfStrings(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const flat = squash(src);
  assertRegex(flat, /usesoroban_sdk::\{[^}]*\bVec\b[^}]*\}|usesoroban_sdk::Vec;/, "Import Vec from soroban_sdk");
  assert(!/std::vec|alloc::vec|externcratealloc|externcratestd|vec!\[/.test(flat), "Use soroban_sdk::Vec, not the std or alloc vector");
  assert(flat.includes("Vec<String>"), "Keep the messages in a Vec<String>");
}

export function testSignLoadsAppendsAndSaves(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const body = squash(fnBody(src, "sign"));
  assert(body.length > 0, "Could not find the body of sign");
  assert(body.includes("author.require_auth()"), "sign must call author.require_auth()");
  assertRegex(
    body,
    LOAD_WITH_DEFAULT,
    "sign must load the list with env.storage().instance().get(&MESSAGES).unwrap_or(Vec::new(&env))"
  );
  assertRegex(body, /\.push_back\(&?message(\.clone\(\))?\)/, "sign must append the message with push_back");
  assertRegex(body, /\.instance\(\)\.set\(&MESSAGES,&\w+\)/, "sign must save the list back with env.storage().instance().set(&MESSAGES, ...)");
  assert(body.indexOf(".push_back(") < body.indexOf(".instance().set("), "Save the list after pushing the new message, not before");
}

export function testSignValidatesMessageAndCapacity(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const rawBody = fnBody(src, "sign");
  const body = squash(rawBody);
  assertRegex(body, /message\.is_empty\(\)|message\.len\(\)(==0|<1|>0|!=0|>=1)/, "sign must reject an empty message");
  assertRegex(rawBody, /"empty message"/, 'An empty message must panic with "empty message"');
  const lenConst = /const\s+(\w+)\s*:\s*u32\s*=\s*64\s*;/.exec(src);
  assert(
    /message\.len\(\)(>|>=|<|<=)/.test(body) && (/\b64\b/.test(body) || (lenConst !== null && body.includes(lenConst[1]!))),
    "sign must compare message.len() with the 64 byte limit (MAX_MESSAGE_LEN)"
  );
  assertRegex(rawBody, /"message too long"/, 'A message over 64 bytes must panic with "message too long"');
  const capConst = /const\s+(\w+)\s*:\s*u32\s*=\s*50\s*;/.exec(src);
  assert(
    /\b50\b/.test(body) || (capConst !== null && body.includes(capConst[1]!)),
    "sign must compare the number of messages with the cap of 50 (MAX_MESSAGES)"
  );
  assertRegex(rawBody, /"guestbook full"/, 'The 51st message must panic with "guestbook full"');
}

export function testCountAndGetReadTheList(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  const countBody = squash(fnBody(src, "count"));
  const getBody = squash(fnBody(src, "get"));
  assert(countBody.includes(".instance().get") && countBody.includes("&MESSAGES"), "count must read the list from instance storage");
  assertRegex(countBody, /\.len\(\)/, "count must return the length of the list");
  assert(getBody.includes(".instance().get") && getBody.includes("&MESSAGES"), "get must read the list from instance storage");
  assertRegex(getBody, /\.get\(index\)/, "get must look up the requested index with Vec::get(index)");
}
