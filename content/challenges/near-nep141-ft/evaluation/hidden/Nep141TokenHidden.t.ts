import { near, assertEq, assertThrows } from "near-sdk-js";
import { Nep141Token } from "../../src/Nep141Token";

export function testHiddenOneYoctoSelfTransferAndBurnConservation(): void {
  near._setContext({ predecessorAccountId: "issuer.testnet", attachedDeposit: 0n });
  const token = new Nep141Token("Consinzo NEAR", "CZN", 1000n);

  // Insufficient storage deposit must fail
  near._setContext({ predecessorAccountId: "bob.testnet", attachedDeposit: 99n });
  assertThrows(() => token.storageDeposit());

  near._setContext({ attachedDeposit: 100n });
  token.storageDeposit("bob.testnet");

  // 0 attached deposit ftTransfer must fail (1-yocto guard)
  near._setContext({ predecessorAccountId: "issuer.testnet", attachedDeposit: 0n });
  assertThrows(() => token.ftTransfer("bob.testnet", 100n));

  // Self-transfer & zero-amount transfer must fail
  near._setContext({ attachedDeposit: 1n });
  assertThrows(() => token.ftTransfer("issuer.testnet", 100n));
  assertThrows(() => token.ftTransfer("bob.testnet", 0n));

  token.ftTransfer("bob.testnet", 300n);
  near._setContext({ predecessorAccountId: "bob.testnet", attachedDeposit: 0n });
  token.ftBurn(100n);
  assertEq(token.ftBalanceOf("bob.testnet"), 200n);
  assertEq(token.ftTotalSupply(), 900n);
}
