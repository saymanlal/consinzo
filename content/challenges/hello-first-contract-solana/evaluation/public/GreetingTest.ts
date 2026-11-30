import { assert, assertContains, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testProgramStructure(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertContains(src, "#[program]", "Missing #[program] macro");
  assertContains(src, "pub fn initialize", "Missing initialize instruction");
  assertContains(src, "pub fn set_greeting", "Missing set_greeting instruction");
  assert(!src.includes("todo!()"), "Remove todo!() placeholders before submitting");
}

export function testStoresGreetingMessage(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertContains(
    src,
    "ctx.accounts.greeting_account.message = message;",
    "Assign message to ctx.accounts.greeting_account.message"
  );
}
