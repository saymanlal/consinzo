import { assertContains, assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testHiddenEmptyStringGuard(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/greeting.move"));
  assertRegex(
    src,
    /assert!\s*\(\s*string::length\s*\(\s*&message\s*\)\s*>\s*0/,
    "Must assert string::length(&message) > 0"
  );
  assertContains(src, "signer::address_of(account)", "Must derive address from signer");
}
