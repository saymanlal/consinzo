import { assert, assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

function clean(ws: ContractWorkspace): string {
  return stripComments(ws.readSource("src/lib.rs")).replace(/\s+\./g, ".");
}

function fnBody(src: string, name: string): string {
  const m = new RegExp("fn\\s+" + name + "\\s*\\(").exec(src);
  if (!m) return "";
  const open = src.indexOf("{", m.index);
  if (open < 0) return "";
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src.charAt(i);
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return src.slice(open, i + 1);
    }
  }
  return "";
}

export function testContractStructureAndNoPlaceholders(ws: ContractWorkspace): void {
  const src = clean(ws);
  assertContains(src, "#[contract]", "Missing #[contract] attribute on the contract struct");
  assertContains(src, "#[contractimpl]", "Missing #[contractimpl] attribute on the impl block");
  assert(!/todo!\s*\(/.test(src), "Remove every todo!() placeholder");
  assert(!/unimplemented!\s*\(/.test(src), "Remove every unimplemented!() placeholder");
  assertRegex(src, /Voted\s*\(\s*Address\s*\)/, "DataKey must keep the Voted(Address) variant");
  for (const name of ["create", "vote", "tally", "winner"]) {
    assert(fnBody(src, name) !== "", "Missing function `" + name + "`");
  }
}

export function testVoteRequiresAuthAndRecordsVoter(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "vote");
  assertRegex(body, /voter\.require_auth\s*\(\s*\)/, "vote must call voter.require_auth()");
  assertRegex(body, /DataKey::Voted\s*\(/, "vote must use the DataKey::Voted(voter) key");
  assertRegex(body, /\.has\s*\(|\.get\s*(::<[^>]*>)?\s*\(/, "vote must look up whether the voter already voted");
  assertRegex(body, /Error::AlreadyVoted/, "A second vote must fail with Error::AlreadyVoted");
  const writes = body.match(/\.set\s*\(/g);
  assert(writes !== null && writes.length >= 2, "vote must store both the Voted flag and the new tally");
}

export function testVoteRejectsInvalidOption(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "vote");
  assertRegex(body, /DataKey::Options/, "vote must load the option count from DataKey::Options");
  assertRegex(
    body,
    /option\s*>=\s*\w+|\w+\s*<=\s*option|option\s*<\s*\w+|\w+\s*>\s*option/,
    "vote must compare `option` with the option count (valid indexes are 0..options)"
  );
  assertRegex(body, /Error::InvalidOption/, "An out-of-range option must fail with Error::InvalidOption");
}

export function testVoteRejectsAfterDeadline(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "vote");
  assertRegex(body, /\.ledger\s*\(\s*\)\.sequence\s*\(\s*\)/, "vote must read env.ledger().sequence()");
  assertRegex(body, /DataKey::EndLedger/, "vote must load the deadline from DataKey::EndLedger");
  assertRegex(body, /Error::PollClosed/, "Voting at or after end_ledger must fail with Error::PollClosed");
  assert(!/timestamp\s*\(/.test(body), "Use the ledger sequence for the deadline, not the timestamp");
}

export function testTallyCountsVotes(ws: ContractWorkspace): void {
  const src = clean(ws);
  const tally = fnBody(src, "tally");
  assertRegex(tally, /DataKey::Tally\s*\(/, "tally must read DataKey::Tally(option)");
  assertRegex(tally, /unwrap_or\s*\(\s*0\s*\)|unwrap_or_default\s*\(/, "tally must return 0 for an option without votes");
  const vote = fnBody(src, "vote");
  assertRegex(vote, /DataKey::Tally\s*\(/, "vote must update DataKey::Tally(option)");
  assertRegex(vote, /\+\s*1\b|\+=\s*1\b|checked_add\s*\(\s*1\s*\)/, "vote must add exactly one to the option's tally");
}

export function testWinnerOnlyAfterDeadline(ws: ContractWorkspace): void {
  const body = fnBody(clean(ws), "winner");
  assertRegex(body, /\.ledger\s*\(\s*\)\.sequence\s*\(\s*\)/, "winner must read env.ledger().sequence()");
  assertRegex(body, /Error::PollStillOpen/, "winner must fail with Error::PollStillOpen before the deadline");
  assertRegex(body, /for\s+\w+\s+in\s|while\s|loop\s*\{|\.iter\s*\(/, "winner must loop over every option");
  assertRegex(body, /DataKey::Tally\s*\(|tally\s*\(/, "winner must read each option's tally");
}
