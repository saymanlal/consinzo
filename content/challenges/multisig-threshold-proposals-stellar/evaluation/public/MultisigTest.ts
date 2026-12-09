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

export function testContractStructure(ws: ContractWorkspace): void {
  const src = load(ws);
  assertRegex(src, /#\[contract\]/, "Missing #[contract] attribute on the contract struct");
  assertRegex(src, /#\[contractimpl\]/, "Missing #[contractimpl] attribute on the impl block");
  assert(!/\b(todo|unimplemented)!\s*\(/.test(src), "Remove every todo!() placeholder");
  assertRegex(
    src,
    /pub\s+fn\s+propose\s*\(\s*env\s*:\s*Env\s*,\s*proposer\s*:\s*Address\s*,\s*to\s*:\s*Address\s*,\s*amount\s*:\s*i128\s*,?\s*\)\s*->\s*u32/,
    "Keep the signature propose(env: Env, proposer: Address, to: Address, amount: i128) -> u32"
  );
  assertRegex(
    src,
    /pub\s+fn\s+approve\s*\(\s*env\s*:\s*Env\s*,\s*signer\s*:\s*Address\s*,\s*proposal_id\s*:\s*u32\s*,?\s*\)/,
    "Keep the signature approve(env: Env, signer: Address, proposal_id: u32)"
  );
  assertRegex(
    src,
    /pub\s+fn\s+execute\s*\(\s*env\s*:\s*Env\s*,\s*proposal_id\s*:\s*u32\s*,?\s*\)/,
    "Keep the signature execute(env: Env, proposal_id: u32)"
  );
}

export function testProposeCreatesAProposal(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "propose"));
  assert(body.length > 0, "propose is missing or empty");
  assertRegex(body, /proposer\.require_auth\(\)/, "propose must call proposer.require_auth()");
  assertRegex(body, /require_signer\(&env,&proposer\)/, "propose must check that the proposer is a signer with require_signer(&env, &proposer)");
  assertRegex(body, /Proposal\{/, "propose must build a Proposal value");
  assertRegex(body, /write_proposal\(&env,/, "propose must save the proposal with write_proposal");
  assertRegex(body, /DataKey::NextId/, "propose must take the id from DataKey::NextId");
}

export function testApproveRecordsASignerOnce(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "approve"));
  assert(body.length > 0, "approve is missing or empty");
  assertRegex(body, /signer\.require_auth\(\)/, "approve must call signer.require_auth()");
  assertRegex(body, /require_signer\(&env,&signer\)/, "approve must check that the caller is a signer with require_signer(&env, &signer)");
  assertRegex(body, /\.approvals\.contains\(&signer\)/, "approve must check proposal.approvals.contains(&signer)");
  assertRegex(body, /"alreadyapproved"/, "approve must panic with \"already approved\" on a second approval by the same signer");
  assertRegex(body, /\.approvals\.push_back\(signer(\.clone\(\))?\)/, "approve must add the signer with proposal.approvals.push_back(signer)");
  assertRegex(body, /write_proposal\(&env,proposal_id,&proposal\)/, "approve must save the changed proposal");
}

export function testExecuteEnforcesTheThreshold(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "execute"));
  assert(body.length > 0, "execute is missing or empty");
  assertRegex(body, /read_threshold\(&env\)/, "execute must read the threshold with read_threshold(&env)");
  assertRegex(body, /\.approvals\.len\(\)/, "execute must count the approvals with proposal.approvals.len()");
  assertRegex(body, /"notenoughapprovals"/, "execute must panic with \"not enough approvals\" below the threshold");
  assertRegex(body, /\.transfer\(/, "execute must send the tokens with token_client(&env).transfer(...)");
}

export function testExecuteRunsOnlyOnce(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "execute"));
  assertRegex(body, /"alreadyexecuted"/, "execute must panic with \"already executed\" for a proposal that was executed before");
  assertRegex(body, /proposal\.executed=true/, "execute must set proposal.executed = true");
  assertRegex(body, /write_proposal\(&env,proposal_id,&proposal\)/, "execute must save the proposal after marking it executed");
}
