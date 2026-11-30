import { assert, assertContains, stripComments, type ContractWorkspace } from "@consinzo/contract-test";

export function testMoveModuleStructure(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/greeting.move"));
  assertContains(src, "struct Greeting has key", "Missing Greeting resource with key ability");
  assertContains(src, "public entry fun set_greeting", "Missing set_greeting entry function");
  assert(!src.includes("abort 0"), "Remove abort 0 placeholder");
}

export function testUpdatesOrMovesResource(ws: ContractWorkspace): void {
  const src = stripComments(ws.readSource("src/greeting.move"));
  assertContains(src, "borrow_global_mut<Greeting>", "Must update existing Greeting via borrow_global_mut");
  assertContains(src, "move_to(", "Must publish initial Greeting via move_to");
}
