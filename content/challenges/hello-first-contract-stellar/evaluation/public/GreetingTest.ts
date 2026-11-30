import { assert, assertContains, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testSorobanContractStructure(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertContains(src, "#[contract]", "Missing #[contract] attribute");
  assertContains(src, "#[contractimpl]", "Missing #[contractimpl] attribute");
  assert(!src.includes("todo!()"), "Remove todo!() placeholders");
}

export function testInstanceStorageUsage(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/lib.rs"));
  assertContains(src, "env.storage().instance().set", "Must save greeting to instance storage");
  assertContains(src, ".get(&GREETING_KEY)", "Must read greeting from instance storage");
}
