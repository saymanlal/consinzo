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

export function testHiddenProposeChecksBeforeItWrites(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "propose"));
  const authAt = body.search(/proposer\.require_auth\(\)/);
  const memberAt = body.search(/require_signer\(&env,&proposer\)/);
  const amountAt = body.search(/"amountmustbepositive"/);
  const firstWrite = body.search(/write_proposal\(|\.set\(/);
  assert(authAt >= 0 && memberAt >= 0, "propose needs proposer.require_auth() and require_signer(&env, &proposer)");
  assert(authAt < memberAt, "Call proposer.require_auth() before require_signer");
  assert(amountAt >= 0, "propose must panic with \"amount must be positive\"");
  assertRegex(body, /ifamount<=0\{panic!\("amountmustbepositive"\)|assert!\(amount>0,"amountmustbepositive"\)/, "propose must reject amount <= 0");
  assert(firstWrite >= 0, "propose must write to storage");
  assert(memberAt < firstWrite && amountAt < firstWrite, "propose must finish every check before it writes to storage");
}

export function testHiddenProposeStartsCleanAndCountsUp(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "propose"));
  assertRegex(
    body,
    /\.instance\(\)\.get(::<[^>]*>)?\(&DataKey::NextId\)\.unwrap_or\(0\)/,
    "The first proposal id is 0: read DataKey::NextId from instance storage with .unwrap_or(0)"
  );
  assertRegex(body, /\.instance\(\)\.set\(&DataKey::NextId,&\((\w+)\+1\)\)/, "Store id + 1 under DataKey::NextId");
  assertRegex(body, /approvals:Vec::new\(&env\)/, "A new proposal starts with no approvals: approvals: Vec::new(&env)");
  assertRegex(body, /executed:false/, "A new proposal starts with executed: false");
  assert(!/executed:true/.test(body), "A new proposal must not be marked executed");
  assert(!/push_back\(/.test(body), "The proposer does not approve automatically: approvals start empty");
  const m = /\.set\(&DataKey::NextId,&\((\w+)\+1\)\)/.exec(body);
  const idName = m ? m[1]! : "id";
  assertRegex(body, new RegExp("write_proposal\\(&env," + idName + ",&"), "Save the proposal under the id you read");
  assertRegex(body, new RegExp("[;}]" + idName + "$|return" + idName + ";?$"), "propose must return the id of the new proposal");
}

export function testHiddenApproveOnlyCountsRealDistinctSigners(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "approve"));
  const authAt = body.search(/signer\.require_auth\(\)/);
  const memberAt = body.search(/require_signer\(&env,&signer\)/);
  const dupAt = body.search(/ifproposal\.approvals\.contains\(&signer\)\{panic!\("alreadyapproved"\)/);
  const executedAt = body.search(/ifproposal\.executed\{panic!\("alreadyexecuted"\)/);
  const pushAt = body.search(/\.approvals\.push_back\(/);
  const saveAt = body.search(/write_proposal\(/);
  assert(authAt >= 0 && memberAt > authAt, "approve must call signer.require_auth() and then require_signer(&env, &signer)");
  assert(dupAt >= 0, "approve must panic with \"already approved\" when proposal.approvals.contains(&signer)");
  assert(executedAt >= 0, "approve must panic with \"already executed\" when proposal.executed is true");
  assert(pushAt >= 0 && saveAt >= 0, "approve must push the signer and save the proposal");
  assert(memberAt < pushAt, "Check that the caller is a signer before recording the approval");
  assert(dupAt < pushAt, "Check for a duplicate approval before push_back");
  assert(executedAt < pushAt, "Reject executed proposals before push_back");
  assert(pushAt < saveAt, "Save the proposal after adding the approval");
  assertEq(count(body, /push_back\(/g), 1, "approve must add exactly one approval");
  assert(!/\.transfer\(|executed=true/.test(body), "approve must not execute the proposal");
  assertRegex(body, /letmutproposal(:Proposal)?=read_proposal\(&env,proposal_id\)/, "approve must load the proposal with read_proposal(&env, proposal_id)");
}

export function testHiddenExecuteThresholdIsExact(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "execute"));
  assertRegex(
    body,
    /ifproposal\.approvals\.len\(\)<(read_threshold\(&env\)|threshold)\{panic!\("notenoughapprovals"\)|if(read_threshold\(&env\)|threshold)>proposal\.approvals\.len\(\)\{panic!\("notenoughapprovals"\)/,
    "Panic with \"not enough approvals\" only when proposal.approvals.len() < threshold: exactly `threshold` approvals are enough"
  );
  assert(!/\.len\(\)<=/.test(body), "Exactly `threshold` approvals must be enough: compare with < and not <=");
  assertRegex(body, /read_threshold\(&env\)/, "execute must use the stored threshold");
  assertRegex(body, /ifproposal\.executed\{panic!\("alreadyexecuted"\)/, "execute must panic with \"already executed\" when proposal.executed is true");
}

export function testHiddenExecuteMarksBeforeItPays(ws: ContractWorkspace): void {
  const body = squash(fnBody(load(ws), "execute"));
  const executedAt = body.search(/ifproposal\.executed\{/);
  const thresholdAt = body.search(/"notenoughapprovals"/);
  const markAt = body.search(/proposal\.executed=true/);
  const saveAt = body.search(/write_proposal\(&env,proposal_id,&proposal\)/);
  const payAt = body.search(/\.transfer\(/);
  assert(executedAt >= 0 && thresholdAt >= 0 && markAt >= 0 && saveAt >= 0 && payAt >= 0, "execute needs both checks, the executed mark, the save and the transfer");
  assert(executedAt < markAt && thresholdAt < markAt, "Run both checks before marking the proposal executed");
  assert(markAt < saveAt, "Set proposal.executed = true before saving the proposal");
  assert(saveAt < payAt, "Save the executed proposal before sending the tokens");
  assertRegex(
    body,
    /token_client\(&env\)\.transfer\(&env\.current_contract_address\(\),&proposal\.to,&proposal\.amount,?\)/,
    "Pay with token_client(&env).transfer(&env.current_contract_address(), &proposal.to, &proposal.amount)"
  );
  assertEq(count(body, /\.transfer\(/g), 1, "execute must pay exactly once");
  assert(!/push_back\(/.test(body), "execute must not add approvals");
}

export function testHiddenProvidedCodeUntouched(ws: ContractWorkspace): void {
  const src = load(ws);
  const init = squash(fnBody(src, "initialize"));
  assertRegex(init, /\.has\(&DataKey::Signers\)/, "initialize must still refuse to run twice");
  assertRegex(init, /threshold==0\|\|threshold>signers\.len\(\)/, "initialize must still validate the threshold");
  const member = squash(fnBody(src, "require_signer"));
  assertRegex(member, /if!signers\.contains\(who\)\{panic!\("notasigner"\)/, "require_signer must still panic with \"not a signer\"");
  const view = squash(fnBody(src, "get_proposal"));
  assert(!/require_auth|\.set\(|write_proposal/.test(view), "get_proposal must stay a free, read-only view");
  assertRegex(squash(fnBody(src, "read_proposal")), /\.persistent\(\)/, "Proposals belong in persistent storage");
}
