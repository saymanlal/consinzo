import { LookupMap, near, assert } from "near-sdk-js";

export type RequestStatus = "PENDING" | "EXECUTED" | "CANCELLED";

export interface PaymentRequest {
  proposer: string;
  receiver: string;
  amount: bigint;
  expiresAt: bigint;
  confirmations: number;
  status: RequestStatus;
}

export class MultisigWallet {
  private members = new LookupMap<boolean>("m:");
  private requests = new LookupMap<PaymentRequest>("r:");
  // Suggested key: `${id}:${account}`
  private confirmed = new LookupMap<boolean>("c:");
  private payouts = new LookupMap<bigint>("p:");
  private memberCount = 0;
  private threshold = 1;
  private nextId = 0;
  private balance = 0n;

  constructor(members: string[], threshold: number) {
    // TODO: reject an empty list, empty account names and duplicates ("Invalid members")
    // TODO: require a whole number 1 <= threshold <= members.length ("Invalid threshold")
    // TODO: store the members, memberCount and threshold
  }

  deposit(): bigint {
    // TODO: require near.attachedDeposit() > 0n ("Deposit required"), add it to the wallet balance, return the new balance
    throw new Error("Not implemented");
  }

  addRequest(receiver: string, amount: bigint, ttlNs: bigint): number {
    // TODO: member only ("Not a member")
    // TODO: validate receiver ("Invalid receiver"), amount ("Invalid amount"), ttlNs ("Invalid ttl")
    // TODO: store a PENDING request expiring at near.blockTimestamp() + ttlNs,
    //       record the proposer's confirmation (confirmations = 1) and return the new id (0, 1, 2, ...)
    throw new Error("Not implemented");
  }

  confirm(id: number): number {
    // TODO: member -> "Unknown request" -> "Request closed" -> "Request expired" -> "Already confirmed"
    // TODO: record the confirmation and return the new count
    throw new Error("Not implemented");
  }

  revoke(id: number): number {
    // TODO: member -> "Unknown request" -> "Request closed" -> "Not confirmed"
    // TODO: remove the confirmation and return the new count (works on expired requests)
    throw new Error("Not implemented");
  }

  execute(id: number): bigint {
    // TODO: member -> "Unknown request" -> "Request closed" -> "Request expired"
    //       -> "Not enough confirmations" -> "Insufficient funds"
    // TODO: mark EXECUTED, debit the wallet balance, credit payouts[receiver], return the amount
    throw new Error("Not implemented");
  }

  cancel(id: number): void {
    // TODO: member -> "Unknown request" -> "Request closed"
    // TODO: the proposer may always cancel; other members only once expired ("Only proposer")
    throw new Error("Not implemented");
  }

  getRequest(id: number): PaymentRequest | null {
    return this.requests.get(String(id));
  }

  hasConfirmed(id: number, account: string): boolean {
    return this.confirmed.containsKey(`${id}:${account}`);
  }

  isMember(account: string): boolean {
    return this.members.containsKey(account);
  }

  getThreshold(): number {
    return this.threshold;
  }

  getMemberCount(): number {
    return this.memberCount;
  }

  getBalance(): bigint {
    return this.balance;
  }

  paidOut(account: string): bigint {
    return this.payouts.get(account) ?? 0n;
  }
}
