import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-near-basics": [
    {
      title: "Named accounts (alice.testnet) and access keys",
      explain: [
        "On NEAR an account has a readable name instead of a long hex address. Names end in near on mainnet and testnet on the test network. An account can create sub-accounts under its own name, such as app.alice.testnet. A contract is deployed to an account, so the account name is also the contract's address.",
        "An account is controlled by access keys, and it can hold several. A full-access key can do anything: send tokens, deploy code, add or remove keys. A function-call key is limited. It can only call chosen methods on one contract and cannot transfer NEAR. Apps use these for routine actions without exposing full control.",
      ],
      example: {
        lang: "Text",
        code: `Account: alice.testnet
  Key 1  full access
         can transfer NEAR, deploy code, manage keys

  Key 2  function call
         receiver: game.testnet
         methods:  play, claim_reward
         cannot transfer NEAR

Sub-account: app.alice.testnet  (created by alice.testnet)`,
        caption: "One account holding a full-access key and a limited key for a single app.",
      },
      keyPoints: [
        "NEAR accounts have readable names and can create sub-accounts.",
        "A full-access key controls everything on the account.",
        "A function-call key is restricted to listed methods on one contract.",
      ],
    },
    {
      title: "Signer vs Predecessor in cross-contract calls",
      explain: [
        "Every NEAR call carries two identities. The signer is the account that signed the original transaction. The predecessor is the account that called the current contract directly. When a user calls your contract, both are the same.",
        "They differ as soon as contracts call each other. If Alice calls contract A and A calls your contract, the signer is still Alice but the predecessor is A. A contract that checks the signer for permission can be tricked: a malicious contract only has to get Alice to call it, then forward a call in her name. Always authorize with the predecessor.",
      ],
      example: {
        lang: "TypeScript",
        code: `@NearBindgen({})
class Vault {
  owner: string = "";

  @call({})
  withdraw_all(): void {
    // The direct caller, not the original transaction signer.
    const caller = near.predecessorAccountId();
    if (caller !== this.owner) {
      throw new Error("Only the owner can withdraw");
    }
    // ... send funds to the owner
  }
}`,
        caption: "The method authorizes the direct caller, so a contract in the middle cannot act as the owner.",
      },
      keyPoints: [
        "Signer is who signed the transaction; predecessor is the direct caller.",
        "The two differ whenever one contract calls another.",
        "Use the predecessor for permission checks.",
      ],
    },
  ],
  "mod-near-security": [
    {
      title: "Async promises and `#[private]` callback guards",
      explain: [
        "A call from one NEAR contract to another is asynchronous. Your method creates a promise, which is a request that runs in a later block, and then finishes. To handle the result you chain a callback, a method on your own contract that runs after the other call completes.",
        "A callback is a public method, so anyone could call it directly with made-up arguments. It must be restricted to the contract itself. In the Rust SDK this is the private attribute named in this lesson's title. In near-sdk-js you pass privateFunction: true to the call decorator. Both check that the predecessor is the contract's own account.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({})
withdraw({ amount }: { amount: string }): NearPromise {
  const user = near.predecessorAccountId();
  const args = JSON.stringify({ receiver_id: user, amount });
  return NearPromise.new(this.tokenId)
    .functionCall("ft_transfer", args, 1n, 30_000_000_000_000n)
    .then(
      NearPromise.new(near.currentAccountId()).functionCall(
        "on_withdraw", JSON.stringify({ user, amount }), 0n, 10_000_000_000_000n
      )
    );
}
@call({ privateFunction: true })
on_withdraw({ user, amount }: { user: string; amount: string }): void { /* ... */ }`,
        caption: "A token transfer is chained to a callback that only the contract itself may call.",
      },
      keyPoints: [
        "Cross-contract calls on NEAR finish in later blocks, not in the same call.",
        "A callback handles the result of a promise.",
        "Callbacks must be private so outsiders cannot call them with fake data.",
      ],
    },
    {
      title: "Reverting state changes when a cross-contract promise fails",
      explain: [
        "Unlike Ethereum, NEAR does not undo a whole transaction when an inner call fails. Each step of a cross-contract call runs on its own, so by the time the other contract fails, the changes your method made are already saved.",
        "This matters for money. Suppose you lower a user's balance and then ask a token contract to send them tokens. If the transfer fails and you do nothing, the user has lost their balance and received nothing. The callback must check whether the promise succeeded and, if not, put the earlier state back. Lower the balance first and restore it on failure, so nobody can withdraw twice mid-call.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ privateFunction: true })
on_withdraw({ user, amount }: { user: string; amount: string }): boolean {
  let succeeded = true;
  try {
    near.promiseResult(0); // throws if the transfer failed
  } catch {
    succeeded = false;
  }
  if (!succeeded) {
    const current = BigInt(this.balances.get(user) ?? "0");
    this.balances.set(user, (current + BigInt(amount)).toString());
  }
  return succeeded;
}`,
        caption: "If the transfer failed, the callback gives the user's balance back.",
      },
      keyPoints: [
        "State saved before a promise is not rolled back when the promise fails.",
        "Check the promise result in the callback every time.",
        "Deduct first, then restore in the callback if the call failed.",
      ],
    },
  ],
};
