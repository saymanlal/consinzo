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

const SEEDS = /seeds\s*=\s*\[\s*b"profile"(\s*\.as_ref\(\))?\s*,\s*user\.key\(\)\.as_ref\(\)\s*,?\s*\]/;

function load(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs"));
}

export function testCreateProfileUsesSeedsAndBump(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = blockAfter(src, /pub\s+struct\s+CreateProfile\b/);
  assert(body.length > 0, "The CreateProfile accounts struct must stay defined");
  const attrs = fieldAttrs(body, "profile");
  assertRegex(attrs, /\binit\b/, "CreateProfile: the profile account must be created with `init`");
  assertRegex(
    attrs,
    SEEDS,
    'CreateProfile: add `seeds = [b"profile", user.key().as_ref()]` to the profile account'
  );
  assertRegex(
    attrs,
    /\bbump\b(?!\s*=)/,
    "CreateProfile: add a bare `bump` after the seeds so Anchor finds the bump for you"
  );
}

export function testCreateProfileStoresBumpAndNickname(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = blockAfter(src, /pub\s+fn\s+create_profile\b/);
  assert(body.length > 0, "Missing create_profile instruction");
  assertRegex(
    body,
    /\.bump\s*=\s*ctx\.bumps\.profile\s*;/,
    "create_profile: save `ctx.bumps.profile` into the profile's `bump` field"
  );
  assertRegex(
    body,
    /\.nickname\s*=\s*nickname(\s*\.clone\(\))?\s*;/,
    "create_profile: save the nickname into the profile's `nickname` field"
  );
}

export function testUpdateNicknameRederivesWithStoredBump(ws: ContractWorkspace): void {
  const src = load(ws);
  const body = blockAfter(src, /pub\s+struct\s+UpdateNickname\b/);
  assert(body.length > 0, "The UpdateNickname accounts struct must stay defined");
  const attrs = fieldAttrs(body, "profile");
  assertRegex(
    attrs,
    SEEDS,
    'UpdateNickname: re-derive the profile with `seeds = [b"profile", user.key().as_ref()]`'
  );
  assertRegex(
    attrs,
    /bump\s*=\s*profile\.bump\b/,
    "UpdateNickname: use the stored bump with `bump = profile.bump`"
  );
  const fn = blockAfter(src, /pub\s+fn\s+update_nickname\b/);
  assertRegex(
    fn,
    /\.nickname\s*=\s*nickname(\s*\.clone\(\))?\s*;/,
    "update_nickname: save the new nickname on the profile"
  );
}

export function testUserIsSignerInBothStructs(ws: ContractWorkspace): void {
  const src = load(ws);
  const signer = /pub\s+user\s*:\s*Signer\s*<\s*'info\s*>/;
  assertRegex(
    blockAfter(src, /pub\s+struct\s+CreateProfile\b/),
    signer,
    "CreateProfile: `user` must be a `Signer<'info>`"
  );
  assertRegex(
    blockAfter(src, /pub\s+struct\s+UpdateNickname\b/),
    signer,
    "UpdateNickname: `user` must be a `Signer<'info>` so a wallet can only reach its own profile"
  );
}

export function testNoTodoLeft(ws: ContractWorkspace): void {
  const src = load(ws);
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder before submitting");
  assert(!/unimplemented!\s*\(/.test(src), "Replace unimplemented!() with real code");
}
