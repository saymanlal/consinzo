import { assert, assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

/** Returns the text between the braces that follow the first match of `header`. */
function blockAfter(src: string, header: RegExp): string {
  const m = header.exec(src);
  if (!m) return "";
  const open = src.indexOf("{", m.index + m[0].length);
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

/** Returns the attribute text written directly above `pub <field>:` inside an accounts struct body. */
function fieldAttrs(body: string, field: string): string {
  const at = body.search(new RegExp("pub\\s+" + field + "\\s*:"));
  if (at < 0) return "";
  const before = body.slice(0, at);
  const prev = /pub\s+\w+\s*:[^\n]*\n(?![\s\S]*pub\s+\w+\s*:)/.exec(before);
  return prev ? before.slice(prev.index + prev[0].length) : before;
}

function lastIndexOfRegex(text: string, pattern: RegExp): number {
  const re = new RegExp(pattern.source, "g");
  let last = -1;
  let m = re.exec(text);
  while (m) {
    last = m.index;
    if (m[0].length === 0) re.lastIndex++;
    m = re.exec(text);
  }
  return last;
}

function load(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs"));
}

export function testHiddenProfileCannotBeRecreated(ws: ContractWorkspace): void {
  const src = load(ws);
  const create = fieldAttrs(blockAfter(src, /pub\s+struct\s+CreateProfile\b/), "profile");
  assert(
    !/init_if_needed/.test(create),
    "CreateProfile must use plain `init`; `init_if_needed` would let the instruction run again on an existing profile"
  );
  assertRegex(create, /payer\s*=\s*user\b/, "CreateProfile: the signer must pay for the new account");
  const update = fieldAttrs(blockAfter(src, /pub\s+struct\s+UpdateNickname\b/), "profile");
  assert(!/\binit/.test(update), "UpdateNickname must not create the account");
  assertRegex(update, /\bmut\b/, "UpdateNickname: the profile must be `mut` so the new nickname is saved");
}

export function testHiddenBumpIsOnlyWrittenAtCreation(ws: ContractWorkspace): void {
  const src = load(ws);
  const update = blockAfter(src, /pub\s+fn\s+update_nickname\b/);
  assert(
    !/\.bump\s*=(?!=)/.test(update),
    "update_nickname must not overwrite the stored bump"
  );
  assert(
    !/\.owner\s*=(?!=)/.test(update),
    "update_nickname must not change the profile owner"
  );
  const create = blockAfter(src, /pub\s+fn\s+create_profile\b/);
  assertRegex(
    create,
    /\.owner\s*=\s*[\w.]*user\.key\(\)\s*;/,
    "create_profile: save the signer's key as the profile owner"
  );
}

export function testHiddenNicknameLengthIsChecked(ws: ContractWorkspace): void {
  const src = load(ws);
  const names = ["create_profile", "update_nickname"];
  for (const name of names) {
    const body = blockAfter(src, new RegExp("pub\\s+fn\\s+" + name + "\\b"));
    assertRegex(
      body,
      /nickname\s*\.\s*len\(\)/,
      name + ": compare `nickname.len()` with MAX_NICKNAME_LEN before saving"
    );
    assertContains(
      body,
      "ProfileError::NicknameTooLong",
      name + ": reject a nickname that is too long with ProfileError::NicknameTooLong"
    );
    assertContains(
      body,
      "ProfileError::EmptyNickname",
      name + ": reject an empty nickname with ProfileError::EmptyNickname"
    );
    const check = body.search(/ProfileError::NicknameTooLong/);
    const write = body.search(/\.nickname\s*=(?!=)/);
    assert(check >= 0 && write > check, name + ": check the nickname before saving it");
  }
}
