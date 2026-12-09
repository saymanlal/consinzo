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

function dataKeyEnum(src: string): { attrs: string; variants: string } | null {
  const m = /((?:#\[[^\]]*\]\s*)*)pub\s+enum\s+DataKey\s*\{([^}]*)\}/.exec(src);
  if (!m) return null;
  return { attrs: m[1] ?? "", variants: m[2] ?? "" };
}

export function testContractStructure(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(src, /#\[contract\]/, "Missing #[contract] attribute on the contract struct");
  assertRegex(src, /#\[contractimpl\]/, "Missing #[contractimpl] attribute on the impl block");
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertRegex(
    src,
    /pub\s+fn\s+set_profile\s*\(\s*env\s*:\s*Env\s*,\s*name\s*:\s*String\s*,\s*age\s*:\s*u32\s*,?\s*\)/,
    "Keep the signature set_profile(env: Env, name: String, age: u32)"
  );
  assertRegex(src, /pub\s+fn\s+get_name\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*String/, "Keep the signature get_name(env: Env) -> String");
  assertRegex(src, /pub\s+fn\s+get_age\s*\(\s*env\s*:\s*Env\s*,?\s*\)\s*->\s*u32/, "Keep the signature get_age(env: Env) -> u32");
}

export function testDataKeyIsAContractTypeEnum(ws: ContractWorkspace): void {
  const found = dataKeyEnum(load(ws));
  assert(found !== null, "Define `pub enum DataKey { Name, Age }`");
  if (found === null) return;
  assertRegex(found.attrs, /#\[contracttype\]/, "Put #[contracttype] directly above `pub enum DataKey`");
  assertRegex(found.variants, /\bName\b/, "DataKey needs a `Name` variant");
  assertRegex(found.variants, /\bAge\b/, "DataKey needs an `Age` variant");
}

export function testSetProfileWritesEachValueUnderItsKey(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "set_profile"));
  assert(body.length > 0, "set_profile is missing or empty");
  assertRegex(body, /\.storage\(\)\.instance\(\)/, "set_profile must use env.storage().instance()");
  assertRegex(body, /\.set\(&DataKey::Name,&name\)/, "set_profile must save the name with .set(&DataKey::Name, &name)");
  assertRegex(body, /\.set\(&DataKey::Age,&age\)/, "set_profile must save the age with .set(&DataKey::Age, &age)");
}

export function testGetNameReadsNameKeyWithDefault(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_name"));
  assert(body.length > 0, "get_name is missing or empty");
  assertRegex(body, /\.instance\(\)\.get(::<[^>]*>)?\(&DataKey::Name\)/, "get_name must read instance storage with .get(&DataKey::Name)");
  assertRegex(body, /unwrap_or(_else)?\(/, "get_name must supply a default with unwrap_or or unwrap_or_else");
  assertRegex(body, /"anonymous"/, "get_name must default to the text \"anonymous\"");
}

export function testGetAgeReadsAgeKeyWithDefault(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "get_age"));
  assert(body.length > 0, "get_age is missing or empty");
  assertRegex(body, /\.instance\(\)\.get(::<[^>]*>)?\(&DataKey::Age\)/, "get_age must read instance storage with .get(&DataKey::Age)");
  assertRegex(body, /\.unwrap_or\(0(_?u32)?\)/, "get_age must default to 0 with .unwrap_or(0)");
}
