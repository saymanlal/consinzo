import { near, assertEq, assertThrows } from "near-sdk-js";
import { TokenDesk, DEPOSIT_CAP } from "../../src/TokenDesk";

const DESK = "desk.testnet";
const TOKEN = "usdt.testnet";
const ALICE = "alice.testnet";
const BOB = "bob.testnet";
const MALLORY = "mallory.testnet";
const POOL = "pool.testnet";

function ctx(predecessor: string, signer: string = predecessor): void {
  near._setContext({
    currentAccountId: DESK,
    predecessorAccountId: predecessor,
    signerAccountId: signer,
    attachedDeposit: 0n,
  });
}

function realDeposit(desk: TokenDesk, sender: string, amount: bigint, msg: string = ""): bigint {
  ctx(TOKEN, sender);
  return desk.ftOnTransfer(sender, amount, msg);
}

function newDesk(): TokenDesk {
  ctx("deployer.testnet");
  return new TokenDesk(TOKEN);
}

export function testHiddenSignerIsNeverAnAuthority(): void {
  const desk = newDesk();

  // A call signed by the token account's key but arriving from another contract is still fake.
  ctx("relay.mallory.testnet", TOKEN);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 700n, ""), "Unknown token");
  // The desk calling itself is not the token either.
  ctx(DESK, MALLORY);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 700n, ""), "Unknown token");
  // Nor is the deployer.
  ctx("deployer.testnet");
  assertThrows(() => desk.ftOnTransfer("deployer.testnet", 700n, ""), "Unknown token");
  assertEq(desk.getTotalHeld(), 0n);

  // Pool tokens moved in a transaction signed by mallory belong to the pool.
  ctx(TOKEN, MALLORY);
  desk.ftOnTransfer(POOL, 900n, "deposit");
  ctx(MALLORY);
  assertThrows(() => desk.requestWithdraw(1n), "Insufficient balance");
  // A relay acting for a signer withdraws from its own balance, not the signer's.
  ctx("relay.mallory.testnet", POOL);
  assertThrows(() => desk.requestWithdraw(900n), "Insufficient balance");
  assertEq(desk.balanceOf(POOL), 900n);
  assertEq(desk.balanceOf(MALLORY), 0n);
  assertEq(desk.getWithdrawal(0), null);
}

export function testHiddenFakeDepositCannotDrainHonestUsers(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 1000n);
  realDeposit(desk, BOB, 1000n);

  ctx(MALLORY);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 2000n, ""), "Unknown token");
  assertThrows(() => desk.ftOnTransfer(ALICE, 2000n, ""), "Unknown token");
  assertThrows(() => desk.requestWithdraw(2000n), "Insufficient balance");
  assertEq(desk.balanceOf(ALICE), 1000n);
  assertEq(desk.balanceOf(BOB), 1000n);
  assertEq(desk.getTotalHeld(), 2000n);
}

export function testHiddenValidationOrder(): void {
  const desk = newDesk();
  ctx(MALLORY);
  assertThrows(() => desk.ftOnTransfer("", 0n, "???"), "Unknown token");
  ctx(TOKEN, ALICE);
  assertThrows(() => desk.ftOnTransfer("", 0n, "???"), "Invalid sender");
  assertThrows(() => desk.ftOnTransfer(ALICE, 0n, "???"), "Invalid amount");
  assertThrows(() => desk.ftOnTransfer(ALICE, -5n, ""), "Invalid amount");
  assertEq(desk.balanceOf(ALICE), 0n);
  assertEq(desk.balanceOf(""), 0n);
  assertEq(desk.getTotalHeld(), 0n);

  ctx(ALICE);
  assertThrows(() => desk.requestWithdraw(0n), "Invalid amount");
  assertThrows(() => desk.requestWithdraw(-1n), "Invalid amount");
  assertThrows(() => desk.requestWithdraw(1n), "Insufficient balance");
  assertEq(desk.getWithdrawal(0), null);

  ctx(MALLORY);
  assertThrows(() => desk.onWithdrawResolved(99, true), "Callback is private");
  ctx(DESK);
  assertThrows(() => desk.onWithdrawResolved(99, true), "Unknown withdrawal");
}

export function testHiddenUnknownMessageRefundsEverything(): void {
  const desk = newDesk();
  assertEq(realDeposit(desk, ALICE, 300n, "swap"), 300n);
  assertEq(realDeposit(desk, ALICE, 300n, "Deposit"), 300n);
  assertEq(realDeposit(desk, ALICE, 300n, " deposit"), 300n);
  assertEq(realDeposit(desk, ALICE, 300n, "{\"action\":\"deposit\"}"), 300n);
  assertEq(desk.balanceOf(ALICE), 0n);
  assertEq(desk.getTotalHeld(), 0n);

  assertEq(realDeposit(desk, ALICE, 300n, "deposit"), 0n);
  assertEq(realDeposit(desk, ALICE, 200n, ""), 0n);
  assertEq(desk.balanceOf(ALICE), 500n);
  assertEq(desk.getTotalHeld(), 500n);
}

export function testHiddenCapBoundaries(): void {
  const desk = newDesk();
  // One huge deposit: exactly the cap is kept.
  assertEq(realDeposit(desk, ALICE, DEPOSIT_CAP + 7n), 7n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP);
  // Already full: nothing is credited, everything is returned, no error.
  assertEq(realDeposit(desk, ALICE, 55n), 55n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP);

  // The cap is per account.
  assertEq(realDeposit(desk, BOB, DEPOSIT_CAP), 0n);
  assertEq(desk.balanceOf(BOB), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP * 2n);

  // Exactly filling the remaining room returns nothing.
  ctx(ALICE);
  const id = desk.requestWithdraw(40n);
  ctx(DESK);
  desk.onWithdrawResolved(id, true);
  assertEq(realDeposit(desk, ALICE, 40n), 0n);
  assertEq(realDeposit(desk, ALICE, 1n), 1n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP * 2n);
}

export function testHiddenRefundIgnoresCap(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, DEPOSIT_CAP);
  ctx(ALICE);
  const id = desk.requestWithdraw(600n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP - 600n);
  // Room opened by the pending withdrawal can be refilled.
  assertEq(realDeposit(desk, ALICE, 1000n), 400n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP + 600n);

  // The transfer fails: the full 600 comes back even though it exceeds the cap.
  ctx(DESK);
  desk.onWithdrawResolved(id, false);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP + 600n);
  assertEq(desk.getTotalHeld(), DEPOSIT_CAP + 600n);
  assertEq(realDeposit(desk, ALICE, 10n), 10n);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP + 600n);
}

export function testHiddenOverlappingWithdrawals(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 1000n);

  ctx(ALICE);
  const a = desk.requestWithdraw(400n);
  const b = desk.requestWithdraw(400n);
  assertEq(a, 0);
  assertEq(b, 1);
  assertEq(desk.balanceOf(ALICE), 200n);
  assertThrows(() => desk.requestWithdraw(201n), "Insufficient balance");
  const c = desk.requestWithdraw(200n);
  assertEq(c, 2);
  assertEq(desk.balanceOf(ALICE), 0n);
  // Pending withdrawals are still tokens the desk holds.
  assertEq(desk.getTotalHeld(), 1000n);

  ctx(DESK);
  desk.onWithdrawResolved(b, false);
  assertEq(desk.balanceOf(ALICE), 400n);
  assertEq(desk.getTotalHeld(), 1000n);
  desk.onWithdrawResolved(a, true);
  assertEq(desk.balanceOf(ALICE), 400n);
  assertEq(desk.getTotalHeld(), 600n);
  desk.onWithdrawResolved(c, true);
  assertEq(desk.balanceOf(ALICE), 400n);
  assertEq(desk.getTotalHeld(), 400n);

  assertEq(desk.getWithdrawal(a)?.status, "DONE");
  assertEq(desk.getWithdrawal(b)?.status, "FAILED");
  assertEq(desk.getWithdrawal(c)?.amount, 200n);
  assertEq(desk.getWithdrawal(c)?.account, ALICE);
}

export function testHiddenCallbackSpoofAndReplay(): void {
  const desk = newDesk();
  realDeposit(desk, ALICE, 1000n);
  realDeposit(desk, MALLORY, 100n);

  ctx(MALLORY);
  const mine = desk.requestWithdraw(100n);
  ctx(ALICE);
  const hers = desk.requestWithdraw(500n);

  // Forged outcomes from outside, including from the token contract and via a signer trick.
  ctx(MALLORY);
  assertThrows(() => desk.onWithdrawResolved(mine, false), "Callback is private");
  assertThrows(() => desk.onWithdrawResolved(hers, true), "Callback is private");
  ctx(TOKEN, MALLORY);
  assertThrows(() => desk.onWithdrawResolved(mine, false), "Callback is private");
  ctx(MALLORY, DESK);
  assertThrows(() => desk.onWithdrawResolved(mine, false), "Callback is private");
  assertEq(desk.getWithdrawal(mine)?.status, "PENDING");
  assertEq(desk.getWithdrawal(hers)?.status, "PENDING");
  assertEq(desk.balanceOf(MALLORY), 0n);

  // Genuine outcomes can be delivered exactly once, in either direction.
  ctx(DESK, MALLORY);
  desk.onWithdrawResolved(mine, true);
  assertThrows(() => desk.onWithdrawResolved(mine, false), "Already resolved");
  assertThrows(() => desk.onWithdrawResolved(mine, true), "Already resolved");
  assertEq(desk.balanceOf(MALLORY), 0n);

  desk.onWithdrawResolved(hers, false);
  assertThrows(() => desk.onWithdrawResolved(hers, true), "Already resolved");
  assertThrows(() => desk.onWithdrawResolved(hers, false), "Already resolved");
  assertEq(desk.getWithdrawal(hers)?.status, "FAILED");
  assertEq(desk.balanceOf(ALICE), 1000n);
  assertEq(desk.getTotalHeld(), 1000n);
}

export function testHiddenLedgerNeverExceedsTokensReceived(): void {
  const desk = newDesk();
  let received = 0n;
  let returned = 0n;
  let paidOut = 0n;

  const deposit = (who: string, amount: bigint, msg: string): void => {
    received += amount;
    returned += realDeposit(desk, who, amount, msg);
  };

  deposit(ALICE, DEPOSIT_CAP - 10n, "");
  deposit(ALICE, 50n, "deposit");
  deposit(BOB, 300n, "stake");
  deposit(BOB, 300n, "");
  deposit(POOL, 5n, "deposit");
  ctx(MALLORY);
  assertThrows(() => desk.ftOnTransfer(MALLORY, 10_000n, ""), "Unknown token");

  ctx(BOB);
  const w1 = desk.requestWithdraw(120n);
  ctx(ALICE);
  const w2 = desk.requestWithdraw(DEPOSIT_CAP);
  ctx(DESK);
  desk.onWithdrawResolved(w1, true);
  paidOut += 120n;
  desk.onWithdrawResolved(w2, false);

  const ledger = desk.balanceOf(ALICE) + desk.balanceOf(BOB) + desk.balanceOf(POOL) + desk.balanceOf(MALLORY);
  assertEq(desk.balanceOf(ALICE), DEPOSIT_CAP);
  assertEq(desk.balanceOf(BOB), 180n);
  assertEq(desk.balanceOf(POOL), 5n);
  assertEq(ledger, received - returned - paidOut);
  assertEq(desk.getTotalHeld(), ledger);
}
