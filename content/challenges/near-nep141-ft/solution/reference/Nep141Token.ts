import { LookupMap, near, assert } from "near-sdk-js";

export class Nep141Token {
  public readonly name: string;
  public readonly symbol: string;
  public readonly storageMinDeposit = 100n;
  private totalSupply: bigint;
  private balances = new LookupMap<bigint>("bal:");
  private registered = new LookupMap<boolean>("reg:");

  constructor(name: string, symbol: string, initialSupply: bigint) {
    assert(initialSupply > 0n, "Initial supply must be positive");
    this.name = name;
    this.symbol = symbol;
    this.totalSupply = initialSupply;
    const creator = near.predecessorAccountId();
    this.registered.set(creator, true);
    this.balances.set(creator, initialSupply);
  }

  storageDeposit(accountId?: string): void {
    assert(near.attachedDeposit() >= this.storageMinDeposit, "Insufficient storage deposit");
    const target = accountId ?? near.predecessorAccountId();
    assert(target.length > 0, "Invalid account ID");
    if (this.registered.get(target) !== true) {
      this.registered.set(target, true);
      this.balances.set(target, 0n);
    }
  }

  ftTransfer(receiverId: string, amount: bigint): void {
    assert(near.attachedDeposit() >= 1n, "Requires attached deposit of at least 1 yoctoNEAR");
    const sender = near.predecessorAccountId();
    assert(receiverId.length > 0 && receiverId !== sender, "Invalid receiver");
    assert(amount > 0n, "Transfer amount must be positive");
    assert(this.registered.get(receiverId) === true, "Receiver account is not registered");

    const senderBal = this.balances.get(sender) ?? 0n;
    assert(senderBal >= amount, "Insufficient token balance");
    this.balances.set(sender, senderBal - amount);
    this.balances.set(receiverId, (this.balances.get(receiverId) ?? 0n) + amount);
  }

  ftBurn(amount: bigint): void {
    assert(amount > 0n, "Burn amount must be positive");
    const caller = near.predecessorAccountId();
    const bal = this.balances.get(caller) ?? 0n;
    assert(bal >= amount, "Insufficient balance to burn");
    this.balances.set(caller, bal - amount);
    this.totalSupply -= amount;
  }

  ftBalanceOf(accountId: string): bigint {
    return this.balances.get(accountId) ?? 0n;
  }

  ftTotalSupply(): bigint {
    return this.totalSupply;
  }

  isRegistered(accountId: string): boolean {
    return this.registered.get(accountId) === true;
  }
}
