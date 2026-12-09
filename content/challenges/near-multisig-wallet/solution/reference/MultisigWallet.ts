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
  private confirmed = new LookupMap<boolean>("c:");
  private payouts = new LookupMap<bigint>("p:");
  private memberCount = 0;
  private threshold: number;
  private nextId = 0;
  private balance = 0n;

  constructor(members: string[], threshold: number) {
    assert(members.length > 0, "Invalid members");
    for (const member of members) {
      assert(member.length > 0 && !this.members.containsKey(member), "Invalid members");
      this.members.set(member, true);
      this.memberCount += 1;
    }
    assert(
      Number.isInteger(threshold) && threshold >= 1 && threshold <= members.length,
      "Invalid threshold"
    );
    this.threshold = threshold;
  }

  private requireMember(): string {
    const caller = near.predecessorAccountId();
    assert(this.members.containsKey(caller), "Not a member");
    return caller;
  }

  private load(id: number, rejectExpired: boolean): PaymentRequest {
    const stored = this.requests.get(String(id));
    assert(stored !== null, "Unknown request");
    const request = stored as PaymentRequest;
    assert(request.status === "PENDING", "Request closed");
    if (rejectExpired) {
      assert(near.blockTimestamp() < request.expiresAt, "Request expired");
    }
    return request;
  }

  deposit(): bigint {
    const amount = near.attachedDeposit();
    assert(amount > 0n, "Deposit required");
    this.balance += amount;
    return this.balance;
  }

  addRequest(receiver: string, amount: bigint, ttlNs: bigint): number {
    const caller = this.requireMember();
    assert(receiver.length > 0, "Invalid receiver");
    assert(amount > 0n, "Invalid amount");
    assert(ttlNs > 0n, "Invalid ttl");

    const id = this.nextId;
    this.nextId += 1;
    this.requests.set(String(id), {
      proposer: caller,
      receiver,
      amount,
      expiresAt: near.blockTimestamp() + ttlNs,
      confirmations: 1,
      status: "PENDING",
    });
    this.confirmed.set(`${id}:${caller}`, true);
    return id;
  }

  confirm(id: number): number {
    const caller = this.requireMember();
    const request = this.load(id, true);
    const key = `${id}:${caller}`;
    assert(!this.confirmed.containsKey(key), "Already confirmed");

    this.confirmed.set(key, true);
    const updated = { ...request, confirmations: request.confirmations + 1 };
    this.requests.set(String(id), updated);
    return updated.confirmations;
  }

  revoke(id: number): number {
    const caller = this.requireMember();
    const request = this.load(id, false);
    const key = `${id}:${caller}`;
    assert(this.confirmed.containsKey(key), "Not confirmed");

    this.confirmed.remove(key);
    const updated = { ...request, confirmations: request.confirmations - 1 };
    this.requests.set(String(id), updated);
    return updated.confirmations;
  }

  execute(id: number): bigint {
    this.requireMember();
    const request = this.load(id, true);
    assert(request.confirmations >= this.threshold, "Not enough confirmations");
    assert(this.balance >= request.amount, "Insufficient funds");

    this.requests.set(String(id), { ...request, status: "EXECUTED" });
    this.balance -= request.amount;
    const previous = this.payouts.get(request.receiver) ?? 0n;
    this.payouts.set(request.receiver, previous + request.amount);
    return request.amount;
  }

  cancel(id: number): void {
    const caller = this.requireMember();
    const request = this.load(id, false);
    const expired = near.blockTimestamp() >= request.expiresAt;
    assert(caller === request.proposer || expired, "Only proposer");
    this.requests.set(String(id), { ...request, status: "CANCELLED" });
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
