import { near, assertEq, assertThrows } from "near-sdk-js";
import { MultisigWallet } from "../src/MultisigWallet";

const ALICE = "alice.testnet";
const BOB = "bob.testnet";
const CAROL = "carol.testnet";
const DAVE = "dave.testnet";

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
  ctx(DAVE, 1000n, funds);
  wallet.deposit();
  return wallet;
}

export function testSetupAndDeposit(): void {
  ctx(ALICE);
  const wallet = new MultisigWallet([ALICE, BOB, CAROL], 2);
  assertEq(wallet.getThreshold(), 2);
  assertEq(wallet.getMemberCount(), 3);
  assertEq(wallet.isMember(BOB), true);
  assertEq(wallet.isMember(DAVE), false);
  assertEq(wallet.getBalance(), 0n);

  ctx(DAVE, 1000n, 700n);
  assertEq(wallet.deposit(), 700n);
  ctx(ALICE, 1000n, 300n);
  assertEq(wallet.deposit(), 1000n);
  ctx(ALICE, 1000n, 0n);
  assertThrows(() => wallet.deposit(), "Deposit required");
  assertEq(wallet.getBalance(), 1000n);
}

export function testProposerIsAutoConfirmed(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  assertEq(id, 0);
  const request = wallet.getRequest(id);
  assertEq(request?.proposer, ALICE);
  assertEq(request?.receiver, DAVE);
  assertEq(request?.amount, 400n);
  assertEq(request?.expiresAt, 1500n);
  assertEq(request?.confirmations, 1);
  assertEq(request?.status, "PENDING");
  assertEq(wallet.hasConfirmed(id, ALICE), true);
  assertEq(wallet.hasConfirmed(id, BOB), false);
  assertEq(wallet.addRequest(DAVE, 1n, 500n), 1);
}

export function testConfirmThenExecutePays(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  assertThrows(() => wallet.execute(id), "Not enough confirmations");

  ctx(BOB, 1100n);
  assertEq(wallet.confirm(id), 2);
  assertEq(wallet.getBalance(), 1000n);
  assertEq(wallet.execute(id), 400n);
  assertEq(wallet.getBalance(), 600n);
  assertEq(wallet.paidOut(DAVE), 400n);
  assertEq(wallet.getRequest(id)?.status, "EXECUTED");
}

export function testOutsiderIsRejected(): void {
  const wallet = fundedWallet(1, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);

  ctx(DAVE, 1000n);
  assertThrows(() => wallet.addRequest(DAVE, 1000n, 500n), "Not a member");
  assertThrows(() => wallet.confirm(id), "Not a member");
  assertThrows(() => wallet.execute(id), "Not a member");
  assertThrows(() => wallet.cancel(id), "Not a member");
  assertEq(wallet.getBalance(), 1000n);
  assertEq(wallet.paidOut(DAVE), 0n);
}

export function testDoubleConfirmIsRejected(): void {
  const wallet = fundedWallet(3, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  assertThrows(() => wallet.confirm(id), "Already confirmed");
  ctx(BOB, 1000n);
  assertEq(wallet.confirm(id), 2);
  assertThrows(() => wallet.confirm(id), "Already confirmed");
  assertEq(wallet.getRequest(id)?.confirmations, 2);
  assertThrows(() => wallet.execute(id), "Not enough confirmations");
}

export function testExpiredRequestCannotExecute(): void {
  const wallet = fundedWallet(2, 1000n);
  ctx(ALICE, 1000n);
  const id = wallet.addRequest(DAVE, 400n, 500n);
  ctx(BOB, 1499n);
  assertEq(wallet.confirm(id), 2);

  ctx(BOB, 1500n);
  assertThrows(() => wallet.execute(id), "Request expired");
  assertEq(wallet.getRequest(id)?.status, "PENDING");
  assertEq(wallet.getBalance(), 1000n);
}
