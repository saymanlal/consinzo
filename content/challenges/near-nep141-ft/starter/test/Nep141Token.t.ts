import { near, assertEq, assertThrows } from "near-sdk-js";
import { Nep141Token } from "../src/Nep141Token";

export function testStorageRegistrationAndFtTransfer(): void {
  near._setContext({ predecessorAccountId: "issuer.testnet", attachedDeposit: 0n });
  const token = new Nep141Token("Consinzo NEAR", "CZN", 1000n);
  assertEq(token.ftBalanceOf("issuer.testnet"), 1000n);

  near._setContext({ predecessorAccountId: "alice.testnet", attachedDeposit: 100n });
  token.storageDeposit();
  assertEq(token.isRegistered("alice.testnet"), true);

  near._setContext({ predecessorAccountId: "issuer.testnet", attachedDeposit: 1n });
  token.ftTransfer("alice.testnet", 250n);
  assertEq(token.ftBalanceOf("alice.testnet"), 250n);
  assertEq(token.ftBalanceOf("issuer.testnet"), 750n);
  assertEq(token.ftTotalSupply(), 1000n);
}

export function testRejectsUnregisteredReceiver(): void {
  near._setContext({ predecessorAccountId: "issuer.testnet", attachedDeposit: 1n });
  const token = new Nep141Token("Consinzo NEAR", "CZN", 500n);
  assertThrows(() => token.ftTransfer("unregistered.testnet", 50n));
}
