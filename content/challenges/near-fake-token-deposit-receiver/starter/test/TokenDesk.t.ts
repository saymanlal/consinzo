import { near, assertEq, assertThrows } from "near-sdk-js";
import { TokenDesk, DEPOSIT_CAP } from "../src/TokenDesk";

const DESK = "desk.testnet";
const TOKEN = "usdt.testnet";
const ALICE = "alice.testnet";
const BOB = "bob.testnet";
const MALLORY = "mallory.testnet";

// predecessor = the direct caller, signer = whoever signed the transaction.
function ctx(predecessor: string, signer: string = predecessor): void {
  near._setContext({
    currentAccountId: DESK,
    predecessorAccountId: predecessor,
    signerAccountId: signer,
    attachedDeposit: 0n,
  });
}

// What the real token contract does after `sender` calls ft_transfer_call on it.
function realDeposit(desk: TokenDesk, sender: string, amount: bigint, msg: string = ""): bigint {
  ctx(TOKEN, sender);
  return desk.ftOnTransfer(sender, amount, msg);
}

function newDesk(): TokenDesk {
  ctx("deployer.testnet");
  return new TokenDesk(TOKEN);
}

export function testHonestDepositAndWithdrawal(): void {
  const desk = newDesk();
  assertEq(desk.getToken(), TOKEN);
  assertEq(realDeposit(desk, ALICE, 500n), 0n);
  assertEq(realDeposit(desk, ALICE, 250n, "deposit"), 0n);
  assertEq(desk.balanceOf(ALICE), 750n);
  assertEq(desk.getTotalHeld(), 750n);

  ctx(ALICE);
  const id = desk.requestWithdraw(300n);
  assertEq(id, 0);
  assertEq(desk.getWithdrawal(id)?.status, "PENDING");
  ctx(DESK, ALICE);
  desk.onWithdrawResolved(id, true);
  assertEq(desk.getWithdrawal(id)?.status, "DONE");
  assertEq(desk.balanceOf(ALICE), 450n);
  assertEq(desk.getTotalHeld(), 450n);
}

export function testDirectCallCannotFakeADeposit(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 500n);

  // Mallory calls the desk herself and claims a deposit that never happened.
  ctx(MALLORY);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 400n, ""), "Unknown token");
  assertEq(desk.balanceOf(MALLORY), 0n);
  assertEq(desk.getTotalHeld(), 500n);
}

export function testWorthlessTokenIsRejected(): void {
  const desk = newDesk();
  // Mallory deploys her own token and runs ft_transfer_call on it.
  ctx("fake-usdt.mallory.testnet", MALLORY);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 1000n, "deposit"), "Unknown token");
  assertEq(desk.balanceOf(MALLORY), 0n);
  assertEq(desk.getTotalHeld(), 0n);
}

export function testDepositIsCreditedToSenderNotSigner(): void {
  const desk = newDesk();
  // Mallory signs a transaction that makes pool.testnet send ITS tokens to the desk.
  ctx(TOKEN, MALLORY);
  assertEq(desk.ftOnTransfer("pool.testnet", 800n, ""), 0n);
  assertEq(desk.balanceOf("pool.testnet"), 800n);
  assertEq(desk.balanceOf(MALLORY), 0n);
}

export function testBalanceCannotBackTwoWithdrawals(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 500n);
  realDeposit(desk, BOB, 500n);

  ctx(ALICE);
  const first = desk.requestWithdraw(500n);
  assertEq(desk.balanceOf(ALICE), 0n);
  // The first transfer has not resolved yet; the same 500 must not be requested again.
  assertThrows(() => desk.requestWithdraw(500n), "Insufficient balance");
  assertEq(desk.getWithdrawal(1), null);

  ctx(DESK, ALICE);
  desk.onWithdrawResolved(first, true);
  assertEq(desk.balanceOf(ALICE), 0n);
  assertEq(desk.balanceOf(BOB), 500n);
  assertEq(desk.getTotalHeld(), 500n);
}

export function testFailedWithdrawalIsRefundedOnce(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 500n);
  ctx(ALICE);
  const id = desk.requestWithdraw(200n);
  assertEq(desk.balanceOf(ALICE), 300n);

  // Nobody but the desk itself may deliver the outcome.
  ctx(ALICE);
  assertThrows(() => desk.onWithdrawResolved(id, false), "Callback is private");
  assertEq(desk.balanceOf(ALICE), 300n);

  ctx(DESK, ALICE);
  desk.onWithdrawResolved(id, false);
  assertEq(desk.getWithdrawal(id)?.status, "FAILED");
  assertEq(desk.balanceOf(ALICE), 500n);
  assertThrows(() => desk.onWithdrawResolved(id, false), "Already resolved");
  assertEq(desk.balanceOf(ALICE), 500n);
  assertEq(desk.getTotalHeld(), 500n);
}

export function testAmountAboveCapIsReturnedNotCredited(): void {
  const desk = newDesk();
  assertEq(realDeposit(desk, ALICE, DEPOSIT_CAP - 100n), 0n);
  // Only 100 fit; the token contract will send the other 400 back to alice.
  assertEq(realDeposit(desk, ALICE, 500n), 400n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP);
}
