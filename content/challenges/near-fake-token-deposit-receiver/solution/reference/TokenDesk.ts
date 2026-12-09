import { LookupMap, near, assert } from "near-sdk-js";

export const DEPOSIT_CAP = 1_000_000n;

export type WithdrawalStatus = "PENDING" | "DONE" | "FAILED";

export interface Withdrawal {
  account: string;
  amount: bigint;
  status: WithdrawalStatus;
}

export class TokenDesk {
  private readonly tokenId: string;
  private balances = new LookupMap<bigint>("b:");
  private withdrawals = new LookupMap<Withdrawal>("w:");
  private nextWithdrawalId = 0;
  private totalHeld = 0n;

  constructor(tokenId: string) {
    assert(tokenId.length > 0, "Invalid token");
    this.tokenId = tokenId;
  }

  // Called by the token contract after ft_transfer_call. Returns the unused amount.
  ftOnTransfer(senderId: string, amount: bigint, msg: string): bigint {
    assert(near.predecessorAccountId() === this.tokenId, "Unknown token");
    assert(senderId.length > 0, "Invalid sender");
    assert(amount > 0n, "Invalid amount");

    if (msg !== "" && msg !== "deposit") {
      return amount;
    }

    const balance = this.balances.get(senderId) ?? 0n;
    const room = balance >= DEPOSIT_CAP ? 0n : DEPOSIT_CAP - balance;
    const accepted = amount > room ? room : amount;
    if (accepted > 0n) {
      this.balances.set(senderId, balance + accepted);
      this.totalHeld += accepted;
    }
    return amount - accepted;
  }

  // Schedules ft_transfer(account, amount) on the token; the outcome arrives in onWithdrawResolved.
  requestWithdraw(amount: bigint): number {
    assert(amount > 0n, "Invalid amount");
    const account = near.predecessorAccountId();
    const balance = this.balances.get(account) ?? 0n;
    assert(balance >= amount, "Insufficient balance");

    this.balances.set(account, balance - amount);
    const id = this.nextWithdrawalId;
    this.nextWithdrawalId += 1;
    this.withdrawals.set(String(id), { account, amount, status: "PENDING" });
    return id;
  }

  onWithdrawResolved(id: number, succeeded: boolean): void {
    assert(near.predecessorAccountId() === near.currentAccountId(), "Callback is private");
    const stored = this.withdrawals.get(String(id));
    assert(stored !== null, "Unknown withdrawal");
    const withdrawal = stored as Withdrawal;
    assert(withdrawal.status === "PENDING", "Already resolved");

    if (succeeded) {
      this.withdrawals.set(String(id), { ...withdrawal, status: "DONE" });
      this.totalHeld -= withdrawal.amount;
      return;
    }

    this.withdrawals.set(String(id), { ...withdrawal, status: "FAILED" });
    const balance = this.balances.get(withdrawal.account) ?? 0n;
    this.balances.set(withdrawal.account, balance + withdrawal.amount);
  }

  balanceOf(account: string): bigint {
    return this.balances.get(account) ?? 0n;
  }

  getWithdrawal(id: number): Withdrawal | null {
    return this.withdrawals.get(String(id));
  }

  getTotalHeld(): bigint {
    return this.totalHeld;
  }

  getToken(): string {
    return this.tokenId;
  }
}
