import { LookupMap, near, assert } from "near-sdk-js";

export const DEPOSIT_CAP = 1_000_000n;

export type WithdrawalStatus = "PENDING" | "DONE" | "FAILED";

export interface Withdrawal {
  account: string;
  amount: bigint;
  status: WithdrawalStatus;
}

// VULNERABLE: this desk works for honest users but can be drained.
// Read the README, find the five flaws and patch them without changing the interface.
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
    assert(amount > 0n, "Invalid amount");

    const account = near.signerAccountId();
    const balance = this.balances.get(account) ?? 0n;
    const next = balance + amount;
    this.balances.set(account, next);
    this.totalHeld += amount;

    return next > DEPOSIT_CAP ? next - DEPOSIT_CAP : 0n;
  }

  // Schedules ft_transfer(account, amount) on the token; the outcome arrives in onWithdrawResolved.
  requestWithdraw(amount: bigint): number {
    assert(amount > 0n, "Invalid amount");
    const account = near.predecessorAccountId();
    const balance = this.balances.get(account) ?? 0n;
    assert(balance >= amount, "Insufficient balance");

    const id = this.nextWithdrawalId;
    this.nextWithdrawalId += 1;
    this.withdrawals.set(String(id), { account, amount, status: "PENDING" });
    return id;
  }

  onWithdrawResolved(id: number, succeeded: boolean): void {
    const stored = this.withdrawals.get(String(id));
    assert(stored !== null, "Unknown withdrawal");
    const withdrawal = stored as Withdrawal;

    if (succeeded) {
      const balance = this.balances.get(withdrawal.account) ?? 0n;
      this.balances.set(withdrawal.account, balance - withdrawal.amount);
      this.totalHeld -= withdrawal.amount;
      this.withdrawals.set(String(id), { ...withdrawal, status: "DONE" });
      return;
    }

    this.withdrawals.set(String(id), { ...withdrawal, status: "FAILED" });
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
