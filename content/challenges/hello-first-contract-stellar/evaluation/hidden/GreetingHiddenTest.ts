import { assertRegex, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testHiddenEmptyGuardAndDefault(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertRegex(src, /!message\.is_empty\(\)/, "Must guard against empty greeting");
  assertRegex(src, /unwrap_or/, "Must provide a fallback default greeting");
}
