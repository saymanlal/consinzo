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
    // TODO: require attachedDeposit >= storageMinDeposit and register accountId
  }

  ftTransfer(receiverId: string, amount: bigint): void {
    // TODO: require 1n attached deposit, amount > 0n, receiver registered, and sufficient balance
  }

  ftBurn(amount: bigint): void {
    // TODO: require amount > 0n and caller balance >= amount, decrease balance & totalSupply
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
