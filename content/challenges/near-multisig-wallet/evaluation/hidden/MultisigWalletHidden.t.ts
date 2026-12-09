import { near, assertEq, assertThrows } from "near-sdk-js";
import { MultisigWallet } from "../../src/MultisigWallet";

const ALICE = "alice.testnet";
const BOB = "bob.testnet";
const CAROL = "carol.testnet";
const DAVE = "dave.testnet";
const ERIN = "erin.testnet";

function ctx(account: string, timestamp: bigint = 1000n, deposit: bigint = 0n): void {
  near._setContext({
    predecessorAccountId: account,
    signerAccountId: account,
    attachedDeposit: deposit,
    blockTimestamp: timestamp,
  });
}

function fundedWallet(threshold: number, funds: bigint): MultisigWallet {
  ctx(ALICE);
  const wallet = new MultisigWallet([ALICE, BOB, CAROL], threshold);
  if (funds > 0n) {
    ctx(DAVE, 1000n, funds);
    wallet.deposit();
  }
  return wallet;
}

export function testHiddenConstructorValidation(): void {
  ctx(ALICE);
  assertThrows(() => new MultisigWallet([], 1), "Invalid members");
  assertThrows(() => new MultisigWallet([ALICE, ""], 1), "Invalid members");
  assertThrows(() => new MultisigWallet([ALICE, BOB, ALICE], 2), "Invalid members");
  assertThrows(() => new MultisigWallet([ALICE, BOB], 0), "Invalid threshold");
  assertThrows(() => new MultisigWallet([ALICE, BOB], 3), "Invalid threshold");
  assertThrows(() => new MultisigWallet([ALICE, BOB], 1.5), "Invalid threshold");
  assertThrows(() => new MultisigWallet([ALICE, BOB], -1), "Invalid threshold");

  // The deployer is not a member unless listed.
  const wallet = new MultisigWallet([BOB, CAROL], 2);
  assertEq(wallet.isMember(ALICE), false);
  assertEq(wallet.getMemberCount(), 2);
  assertThrows(() => wallet.addRequest(DAVE, 1n, 10n), "Not a member");

  const solo = new MultisigWallet([ALICE], 1);
  assertEq(solo.getThreshold(), 1);
}

export function testHiddenAddRequestValidationOrder(): void {
  const wallet = fundedWallet(2, 0n);
  ctx(ALICE, 1000n);
  assertThrows(() => wallet.addRequest("", 0n, 0n), "Invalid receiver");
  assertThrows(() => wallet.addRequest(DAVE, 0n, 0n), "Invalid amount");
  assertThrows(() => wallet.addRequest(DAVE, -5n, 10n), "Invalid amount");
  assertThrows(() => wallet.addRequest(DAVE, 5n, 0n), "Invalid ttl");
  assertThrows(() => wallet.addRequest(DAVE, 5n, -1n), "Invalid ttl");
  ctx(ERIN, 1000n);
  assertThrows(() => wallet.addRequest("", 0n, 0n), "Not a member");

  // Failed calls must not consume ids, and an unfunded wallet may still open requests.
  ctx(BOB, 2000n);
  assertEq(wallet.addRequest(DAVE, 5n, 10n), 0);
  assertEq(wallet.getRequest(0)?.expiresAt, 2010n);
  assertEq(wallet.getRequest(0)?.proposer, BOB);
  assertEq(wallet.getRequest(1), null);
  assertEq(wallet.hasConfirmed(1, BOB), false);
}

export function testHiddenRevokeRestoresThresholdGate(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  ctx(BOB, 1000n);
  assertEq(wallet.confirm(id), 2);
  assertEq(wallet.revoke(id), 1);
  assertEq(wallet.hasConfirmed(id, BOB), false);
  assertThrows(() => wallet.revoke(id), "Not confirmed");
  assertThrows(() => wallet.execute(id), "Not enough confirmations");

  ctx(CAROL, 1000n);
  assertThrows(() => wallet.revoke(id), "Not confirmed");

  // The proposer can withdraw the automatic confirmation too.
  ctx(ALICE, 1000n);
  assertEq(wallet.revoke(id), 0);
  assertEq(wallet.confirm(id), 1);
  ctx(BOB, 1000n);
  assertEq(wallet.confirm(id), 2);
  assertEq(wallet.execute(id), 400n);
  assertEq(wallet.paidOut(DAVE), 400n);
}

export function testHiddenExecuteOnlyOnce(): void {
  const wallet = fundedWallet(1, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  assertEq(wallet.getBalance(), 1000n);
  assertEq(wallet.execute(id), 400n);
  assertThrows(() => wallet.execute(id), "Request closed");
  ctx(BOB, 1000n);
  assertThrows(() => wallet.execute(id), "Request closed");
  assertThrows(() => wallet.confirm(id), "Request closed");
  assertThrows(() => wallet.revoke(id), "Request closed");
  assertThrows(() => wallet.cancel(id), "Request closed");
  ctx(ALICE, 1000n);
  assertThrows(() => wallet.cancel(id), "Request closed");
  assertEq(wallet.getBalance(), 600n);
  assertEq(wallet.paidOut(DAVE), 400n);
  assertEq(wallet.getRequest(id)?.confirmations, 1);
}

export function testHiddenInsufficientFundsThenTopUp(): void {
  const wallet = fundedWallet(2, 100n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 250n, 500n);
  // Missing approvals are reported before missing funds.
  assertThrows(() => wallet.execute(id), "Not enough confirmations");
  ctx(CAROL, 1000n);
  wallet.confirm(id);
  assertThrows(() => wallet.execute(id), "Insufficient funds");
  assertEq(wallet.getRequest(id)?.status, "PENDING");
  assertEq(wallet.getBalance(), 100n);

  ctx(ERIN, 1200n, 150n);
  assertEq(wallet.deposit(), 250n);
  ctx(CAROL, 1200n);
  assertEq(wallet.execute(id), 250n);
  assertEq(wallet.getBalance(), 0n);
  assertEq(wallet.paidOut(DAVE), 250n);
}

export function testHiddenExpiryBoundaries(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);

  ctx(BOB, 1500n);
  assertThrows(() => wallet.confirm(id), "Request expired");
  assertEq(wallet.getRequest(id)?.confirmations, 1);
  assertEq(wallet.hasConfirmed(id, BOB), false);
  // Revoking still works after expiry, and the stored status is untouched.
  ctx(ALICE, 9999n);
  assertEq(wallet.revoke(id), 0);
  assertEq(wallet.getRequest(id)?.status, "PENDING");

  // One nanosecond before expiry everything still works.
  ctx(ALICE, 2000n);
  const second = wallet.addRequest(ERIN, 100n, 1n);
  ctx(BOB, 2000n);
  assertEq(wallet.confirm(second), 2);
  assertEq(wallet.execute(second), 100n);
  assertEq(wallet.paidOut(ERIN), 100n);
}

export function testHiddenCancelRules(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const live = wallet.addRequest(DAVE, 400n, 500n);
  const stale = wallet.addRequest(DAVE, 300n, 100n);

  // Another member cannot veto a live request.
  ctx(BOB, 1050n);
  assertThrows(() => wallet.cancel(live), "Only proposer");
  assertThrows(() => wallet.cancel(stale), "Only proposer");
  assertThrows(() => wallet.cancel(77), "Unknown request");
  assertEq(wallet.getRequest(live)?.status, "PENDING");

  // Once expired, any member may clean it up.
  ctx(BOB, 1100n);
  wallet.cancel(stale);
  assertEq(wallet.getRequest(stale)?.status, "CANCELLED");
  assertThrows(() => wallet.cancel(stale), "Request closed");

  // The proposer may cancel a live request, even a fully confirmed one.
  wallet.confirm(live);
  ctx(ALICE, 1100n);
  wallet.cancel(live);
  assertEq(wallet.getRequest(live)?.status, "CANCELLED");
  ctx(BOB, 1100n);
  assertThrows(() => wallet.execute(live), "Request closed");
  assertEq(wallet.getBalance(), 1000n);
  assertEq(wallet.paidOut(DAVE), 0n);
}

export function testHiddenCheckOrder(): void {
  const wallet = fundedWallet(3, 0n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);

  ctx(ERIN, 5000n);
  assertThrows(() => wallet.confirm(42), "Not a member");
  assertThrows(() => wallet.revoke(42), "Not a member");
  assertThrows(() => wallet.execute(id), "Not a member");

  ctx(BOB, 5000n);
  assertThrows(() => wallet.confirm(42), "Unknown request");
  assertThrows(() => wallet.revoke(42), "Unknown request");
  assertThrows(() => wallet.execute(42), "Unknown request");
  // Expired beats the method-specific rule.
  assertThrows(() => wallet.execute(id), "Request expired");
  ctx(ALICE, 5000n);
  assertThrows(() => wallet.confirm(id), "Request expired");

  // Closed beats expired.
  wallet.cancel(id);
  assertThrows(() => wallet.confirm(id), "Request closed");
  assertThrows(() => wallet.execute(id), "Request closed");
  assertThrows(() => wallet.revoke(id), "Request closed");
}

export function testHiddenIndependentRequestsAndConservation(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const a = wallet.addRequest(DAVE, 300n, 500n);
  ctx(BOB, 1000n);
  const b = wallet.addRequest(ERIN, 600n, 500n);
  ctx(CAROL, 1000n);
  const c = wallet.addRequest(DAVE, 200n, 500n);
  assertEq(a, 0);
  assertEq(b, 1);
  assertEq(c, 2);

  // Confirmations do not leak between requests.
  assertEq(wallet.hasConfirmed(a, BOB), false);
  assertEq(wallet.hasConfirmed(b, BOB), true);
  assertEq(wallet.confirm(a), 2);
  assertEq(wallet.getRequest(b)?.confirmations, 1);
  assertEq(wallet.getRequest(c)?.confirmations, 1);

  assertEq(wallet.execute(a), 300n);
  ctx(ALICE, 1000n);
  assertEq(wallet.confirm(b), 2);
  assertEq(wallet.confirm(c), 2);
  assertEq(wallet.execute(b), 600n);
  // 100 left: the third request is approved but cannot be paid.
  assertThrows(() => wallet.execute(c), "Insufficient funds");

  assertEq(wallet.getBalance(), 100n);
  assertEq(wallet.paidOut(DAVE), 300n);
  assertEq(wallet.paidOut(ERIN), 600n);
  assertEq(wallet.getBalance() + wallet.paidOut(DAVE) + wallet.paidOut(ERIN), 1000n);
}
