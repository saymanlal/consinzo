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

export function testHiddenKeysAreNotCrossWired(ws: ContractWorkspace): void {
  const src = load(ws);
  const setter = squash(fnBody(src, "set_profile"));
  assert(!/\.set\(&DataKey::Age,&name\)/.test(setter), "The name must not be saved under DataKey::Age");
  assert(!/\.set\(&DataKey::Name,&age\)/.test(setter), "The age must not be saved under DataKey::Name");
  assert(!/DataKey::Age/.test(fnBody(src, "get_name")), "get_name must only use DataKey::Name");
  assert(!/DataKey::Name/.test(fnBody(src, "get_age")), "get_age must only use DataKey::Age");
}

export function testHiddenUpdateReplacesBothValues(ws: ContractWorkspace): void {
  const src = load(ws);
  const raw = fnBody(src, "set_profile");
  const body = squash(raw);
  assert(!/\.has\(/.test(body), "set_profile must not check for an existing profile: an update replaces it");
  assert(!/\bif\b|\bmatch\b/.test(raw), "set_profile must save both values unconditionally");
  assertEq(count(body, /\.set\(/g), 2, "set_profile must make exactly two writes: one per value");
  assert(body.indexOf(".set(&DataKey::Name,&name)") >= 0 && body.indexOf(".set(&DataKey::Age,&age)") >= 0, "set_profile must write both keys");
}

export function testHiddenGettersAreReadOnlyWithExactDefaults(ws: ContractWorkspace): void {
  const src = load(ws);
  const name = squash(fnBody(src, "get_name"));
  const age = squash(fnBody(src, "get_age"));
  assertRegex(
    name,
    /String::from_str\(&env,"anonymous"\)/,
    "Build the default name with String::from_str(&env, \"anonymous\")"
  );
  for (const body of [name, age]) {
    assert(!/\.set\(|\.remove\(/.test(body), "The getters must only read, never write");
    assert(!/\.unwrap\(\)|\.expect\(|panic!/.test(body), "The getters must return a default, not panic");
  }
  assert(!/symbol_short!|Symbol::new/.test(src), "Use the DataKey variants as keys, not symbols");
  assert(!/\.persistent\s*\(\s*\)|\.temporary\s*\(\s*\)/.test(src), "Use instance storage only");
}
