import { assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testHiddenEmptyMessageGuard(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertRegex(
    src,
    /require!\s*\(\s*!message\.is_empty\(\)/,
    "Must guard against empty greeting messages with require!(!message.is_empty(), ...)"
  );
  assertContains(src, "pub struct GreetingAccount", "GreetingAccount struct must remain defined");
}
