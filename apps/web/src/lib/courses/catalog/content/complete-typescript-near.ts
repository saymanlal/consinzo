import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "tsnear-mod-1": [
    {
      title: "Types, classes and methods",
      explain: [
        "TypeScript is JavaScript with types. A type says what kind of value a variable holds, such as string, number or boolean. The compiler checks your code against these types before it runs, which catches many mistakes early.",
        "A class is a blueprint that bundles data, called fields, with functions that work on that data, called methods. Inside a method, this refers to the current object.",
        "NEAR contracts in TypeScript are written as a class. The fields are the contract's saved state and the methods are what users call.",
      ],
      example: {
        lang: "TypeScript",
        code: `class Counter {
  count: number = 0;
  owner: string;

  constructor(owner: string) {
    this.owner = owner;
  }

  increment(by: number): number {
    this.count += by;
    return this.count;
  }
}`,
        caption: "A plain TypeScript class with typed fields, a constructor and one method.",
      },
      keyPoints: [
        "Types are checked before the code runs.",
        "A class groups fields and the methods that use them.",
        "A NEAR contract is a class: fields are state, methods are the API.",
      ],
    },
    {
      title: "A contract class with @NearBindgen",
      explain: [
        "near-sdk-js is the library for writing NEAR contracts in JavaScript and TypeScript. Its NearBindgen decorator turns an ordinary class into a contract. A decorator is a marker starting with an at sign that adds behaviour to the class or method below it.",
        "With the decorator in place, the SDK loads the class fields from on-chain storage before each call and saves them again afterwards. You just read and assign fields.",
        "Methods are exposed with the view and call decorators. Each method receives its arguments as a single object, because callers send arguments as JSON.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { NearBindgen, call, view } from "near-sdk-js";

@NearBindgen({})
class StatusMessage {
  message: string = "hello";

  @view({})
  get_message(): string { return this.message; }

  @call({})
  set_message({ message }: { message: string }): void {
    this.message = message;
  }
}`,
        caption: "A complete contract that stores one message and lets callers read or replace it.",
      },
      keyPoints: [
        "NearBindgen turns a class into a NEAR contract.",
        "Class fields are loaded from and saved to storage automatically.",
        "Arguments arrive as one object, so methods destructure it.",
      ],
    },
    {
      title: "Using bigint for token amounts",
      explain: [
        "NEAR amounts are counted in yoctoNEAR, the smallest unit. One NEAR is 10 to the power 24 yoctoNEAR. The JavaScript number type is only exact up to about 9 followed by 15 zeros, so it would round real balances.",
        "bigint is a built-in type for whole numbers of any size. You write a literal with an n at the end, such as 10n. A bigint and a number cannot be mixed in one calculation.",
        "JSON has no bigint, so amounts travel in and out of a contract as strings. Convert with BigInt on the way in and toString on the way out.",
      ],
      example: {
        lang: "TypeScript",
        code: `const ONE_NEAR: bigint = 10n ** 24n;

function addDeposit(currentBalance: string, deposit: string): string {
  const total = BigInt(currentBalance) + BigInt(deposit);
  return total.toString();
}

// 1.5 NEAR + 0.5 NEAR, written in yoctoNEAR
const half = ONE_NEAR / 2n;
addDeposit((ONE_NEAR + half).toString(), half.toString());`,
        caption: "Amounts are passed as strings, added as bigint and returned as a string.",
      },
      keyPoints: [
        "1 NEAR is 10^24 yoctoNEAR, too large for the number type.",
        "bigint handles whole numbers of any size exactly.",
        "Send and receive amounts as strings in JSON.",
      ],
    },
  ],
  "tsnear-mod-2": [
    {
      title: "@view and @call methods",
      explain: [
        "Every public contract method is marked as either a view or a call. A view method only reads state. It needs no transaction and no signature, so anyone can run it for free, and it cannot know who is asking.",
        "A call method can change state. It must be sent as a transaction signed by an account, and it costs gas, the fee for computation. Inside a call you can see who called and how much NEAR was attached.",
        "By default a call method rejects attached NEAR. Add the payableFunction option to accept deposits.",
      ],
      example: {
        lang: "TypeScript",
        code: `@NearBindgen({})
class Counter {
  count: number = 0;
  @view({})
  get_count(): number { return this.count; }

  @call({})
  increment(): void { this.count += 1; }

  @call({ payableFunction: true })
  donate(): void {
    near.log("received " + near.attachedDeposit().toString());
  }
}`,
        caption: "A free read-only method, a state-changing method and a method that accepts attached NEAR.",
      },
      keyPoints: [
        "View methods read state for free and cannot change it.",
        "Call methods need a signed transaction and cost gas.",
        "A call must be marked payable to accept NEAR.",
      ],
    },
    {
      title: "Setting up state with @initialize",
      explain: [
        "Field defaults in the class give a contract its starting values. Often that is not enough, because some values are only known at deployment, such as who the owner is.",
        "A method marked with the initialize decorator is the contract's setup step. It can take arguments and it can run only once. A second attempt fails, so nobody can reset the contract later.",
        "Adding requireInit to NearBindgen makes every other method fail until initialisation has happened. Deploy and initialise in the same transaction so that no one else can call the setup method first.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { NearBindgen, initialize, view } from "near-sdk-js";

@NearBindgen({ requireInit: true })
class Registry {
  owner: string = "";

  @initialize({})
  init({ owner }: { owner: string }): void {
    this.owner = owner;
  }

  @view({})
  get_owner(): string { return this.owner; }
}`,
        caption: "The contract must be initialised with an owner before any other method works.",
      },
      keyPoints: [
        "The initialize method sets starting state and runs only once.",
        "requireInit blocks all other methods until setup is done.",
        "Deploy and initialise together to avoid someone else doing it.",
      ],
    },
    {
      title: "Who is calling: predecessorAccountId",
      explain: [
        "A contract often needs to know who called it, to record a deposit under the right name or to restrict a method to the owner. near.predecessorAccountId returns the account that made the current call.",
        "That account is the direct caller. If a user calls your contract, it is the user. If another contract calls yours, it is that contract.",
        "NEAR account IDs are readable strings, such as alice.near, so the result can be compared with a stored owner or used as a map key. It is only meaningful inside call methods.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { NearBindgen, call, near, assert } from "near-sdk-js";

@NearBindgen({})
class Settings {
  owner: string = "owner.near";
  fee: number = 0;

  @call({})
  set_fee({ fee }: { fee: number }): void {
    const caller = near.predecessorAccountId();
    assert(caller === this.owner, "only the owner can set the fee");
    this.fee = fee;
  }
}`,
        caption: "The method compares the direct caller with the stored owner before changing the fee.",
      },
      keyPoints: [
        "predecessorAccountId is the account that directly called the method.",
        "It can be a user or another contract.",
        "Use it for ownership checks and per-user records.",
      ],
    },
    {
      title: "Collections: LookupMap, UnorderedMap and Vector",
      explain: [
        "A plain array or object kept in a class field is loaded and saved in full on every call. That is fine for a few items but becomes slow and expensive as it grows. SDK collections store each entry under its own storage key and load only what you touch.",
        "LookupMap is a key to value store with get and set. It is the cheapest, but you cannot loop over it. UnorderedMap also tracks its keys, so it can be listed. Vector is an ordered list with push, get by index and a length.",
        "Each collection takes a short unique prefix so its keys do not clash with another collection.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { NearBindgen, call, near, LookupMap, Vector } from "near-sdk-js";

@NearBindgen({})
class Guestbook {
  notes = new LookupMap<string>("n");
  authors = new Vector<string>("a");

  @call({})
  sign({ note }: { note: string }): void {
    const author = near.predecessorAccountId();
    if (this.notes.get(author) === null) this.authors.push(author);
    this.notes.set(author, note);
  }
}`,
        caption: "A LookupMap holds one note per account and a Vector keeps the list of authors.",
      },
      keyPoints: [
        "SDK collections load only the entries you use.",
        "LookupMap cannot be iterated; UnorderedMap and Vector can.",
        "Give every collection a unique prefix.",
      ],
    },
  ],
  "tsnear-mod-3": [
    {
      title: "Fungible tokens (NEP-141)",
      explain: [
        "A fungible token is one where every unit is identical, like a currency. NEP-141 is the NEAR standard that says which methods such a token contract must have, so wallets and exchanges can work with any token.",
        "The core methods are ft_transfer to send tokens, ft_balance_of to read a balance and ft_total_supply. ft_transfer_call sends tokens to another contract and tells it about the transfer in the same step.",
        "Amounts are passed as strings. Transfer methods require exactly one yoctoNEAR attached. That tiny deposit forces the wallet to ask the user for full approval.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ payableFunction: true })
ft_transfer({ receiver_id, amount }: { receiver_id: string; amount: string }): void {
  assert(near.attachedDeposit() === 1n, "attach exactly 1 yoctoNEAR");
  const sender = near.predecessorAccountId();
  const value = BigInt(amount);
  const senderBalance = BigInt(this.balances.get(sender) ?? "0");
  assert(value > 0n && senderBalance >= value, "not enough balance");

  const receiverBalance = BigInt(this.balances.get(receiver_id) ?? "0");
  this.balances.set(sender, (senderBalance - value).toString());
  this.balances.set(receiver_id, (receiverBalance + value).toString());
}`,
        caption: "A simplified ft_transfer that checks the one yocto deposit and the balance, then moves the tokens.",
      },
      keyPoints: [
        "NEP-141 defines the standard methods of a fungible token.",
        "Amounts are strings that hold large whole numbers.",
        "Transfers require one yoctoNEAR attached as a safety check.",
      ],
    },
    {
      title: "NFTs (NEP-171)",
      explain: [
        "A non-fungible token, or NFT, is a token that is unique. Each one has its own ID and its own owner. NEP-171 is the NEAR core standard for NFT contracts.",
        "The main methods are nft_transfer, which moves a token to a new owner, and nft_token, which returns a token's ID and owner. The contract keeps a map from token ID to owner account.",
        "Only the current owner may transfer a token, so the contract compares the caller with the stored owner. Separate standards add metadata, such as a name and image link, and approvals for marketplaces.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ payableFunction: true })
nft_transfer({ receiver_id, token_id }: { receiver_id: string; token_id: string }): void {
  assert(near.attachedDeposit() === 1n, "attach exactly 1 yoctoNEAR");
  const owner = this.owners.get(token_id);
  assert(owner !== null, "token does not exist");
  assert(owner === near.predecessorAccountId(), "only the owner can transfer");
  this.owners.set(token_id, receiver_id);
}

@view({})
nft_token({ token_id }: { token_id: string }) {
  const owner_id = this.owners.get(token_id);
  return owner_id === null ? null : { token_id, owner_id };
}`,
        caption: "A minimal NFT transfer with an owner check, and the view that returns a token's owner.",
      },
      keyPoints: [
        "Each NFT has a unique ID and one owner.",
        "NEP-171 defines nft_transfer and nft_token.",
        "Only the current owner may transfer a token.",
      ],
    },
    {
      title: "Storage registration and deposits",
      explain: [
        "On NEAR, a contract pays for the storage it uses by keeping some NEAR locked in its account. This is called storage staking. Every new balance entry or record makes the contract hold a little more.",
        "If anyone could add records for free, an attacker could fill the contract with entries and drain its funds. So contracts ask each user to pay for their own storage first.",
        "The usual pattern is registration. A user calls a payable method with a small deposit, and the contract marks the account as registered. Token transfers to an unregistered account are refused. The storage management standard names this method storage_deposit.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ payableFunction: true })
storage_deposit(): void {
  const account = near.predecessorAccountId();
  assert(this.registered.get(account) === null, "already registered");
  assert(near.attachedDeposit() >= this.minStorageDeposit, "deposit too small");
  this.registered.set(account, true);
}

@view({})
is_registered({ account_id }: { account_id: string }): boolean {
  return this.registered.get(account_id) !== null;
}`,
        caption: "A user pays a minimum deposit once to cover the storage their record will use.",
      },
      keyPoints: [
        "Contracts lock NEAR in proportion to the storage they use.",
        "Users should pay for the storage their own data needs.",
        "Check registration before writing data for an account.",
      ],
    },
    {
      title: "Returning long lists page by page",
      explain: [
        "Every call has a gas limit, and reading each item costs gas. A method that returns a whole list works while the list is short and then starts failing once it has grown.",
        "The fix is pagination: return the list one page at a time. NEAR standards use two arguments for this. from_index is where to start and limit is the maximum number of items to return.",
        "The contract should cap limit itself, so a caller cannot ask for a page too large to fit. The app calls again with a higher from_index until it gets fewer items than it asked for.",
      ],
      example: {
        lang: "TypeScript",
        code: `@view({})
get_members({ from_index = 0, limit = 50 }: { from_index?: number; limit?: number }): string[] {
  const size = Math.min(limit, 100);
  const end = Math.min(from_index + size, this.members.length);
  const page: string[] = [];
  for (let i = from_index; i < end; i++) {
    page.push(this.members.get(i) as string);
  }
  return page;
}`,
        caption: "A view method that returns at most 100 items from a Vector, starting at from_index.",
      },
      keyPoints: [
        "Returning an unbounded list will eventually run out of gas.",
        "Use from_index and limit to return one page at a time.",
        "Cap the page size inside the contract.",
      ],
    },
  ],
  "tsnear-mod-4": [
    {
      title: "Testing with near-workspaces",
      explain: [
        "near-workspaces is a testing library that starts a local NEAR sandbox, a private copy of the chain on your machine. Tests create accounts, deploy the compiled contract and call its methods with real transactions.",
        "This shows behaviour that unit tests cannot: who the caller is, attached deposits, gas and calls between contracts.",
        "A test usually creates a worker, deploys the contract from the root account, creates a few user accounts and then mixes calls and views with assertions. Shut the worker down at the end. Any test runner works; the NEAR project templates use ava.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { Worker } from "near-workspaces";

const worker = await Worker.init();
const root = worker.rootAccount;
const contract = await root.devDeploy("build/counter.wasm");
const alice = await root.createSubAccount("alice");

await alice.call(contract, "increment", {});
const count = await contract.view("get_count", {});
console.assert(count === 1, "count should be 1");

await worker.tearDown();`,
        caption: "A sandbox test deploys the contract, calls it from a user account and checks a view result.",
      },
      keyPoints: [
        "near-workspaces runs your contract on a local sandbox chain.",
        "Tests use real accounts, transactions and deposits.",
        "Test rejected callers and failures as well as normal use.",
      ],
    },
    {
      title: "Predecessor versus signer",
      explain: [
        "NEAR gives a contract two different answers to the question of who is calling. The signer is the account that signed the original transaction. The predecessor is the account that made this particular call.",
        "They are the same when a user calls your contract directly. They differ when the user calls contract A and A then calls yours: the signer is still the user, but the predecessor is A.",
        "Permission checks must use the predecessor. If you check the signer, any contract a user happens to interact with can call yours and be treated as that user. This is a well known NEAR bug.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({})
withdraw_all(): void {
  // Wrong: a malicious contract the owner calls would pass this check.
  // assert(near.signerAccountId() === this.owner, "not owner");

  // Right: only a call made directly by the owner passes.
  assert(near.predecessorAccountId() === this.owner, "not owner");
  this.payOut(this.owner);
}`,
        caption: "The owner check uses the direct caller, not the account that signed the transaction.",
      },
      keyPoints: [
        "The signer started the transaction; the predecessor made this call.",
        "They differ whenever another contract sits in between.",
        "Always use the predecessor for permission checks.",
      ],
    },
    {
      title: "Callbacks and undoing state after a failed call",
      explain: [
        "A call from one NEAR contract to another does not happen inside your method. Your method finishes and saves its state first, and the other contract runs later in a separate step. If that later step fails, your saved changes stay.",
        "To learn the outcome, you chain a callback: a method on your own contract that runs after the other call ends. In it you read the result and, if the call failed, undo what you changed earlier, such as giving a balance back.",
        "Mark the callback private so only your own contract can call it. Otherwise anyone could call it and trigger a refund.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ privateFunction: true })
on_payout_done({ user, amount }: { user: string; amount: string }): boolean {
  let succeeded = true;
  try {
    near.promiseResult(0);
  } catch {
    succeeded = false;
  }
  if (!succeeded) {
    const current = BigInt(this.balances.get(user) ?? "0");
    this.balances.set(user, (current + BigInt(amount)).toString());
  }
  return succeeded;
}`,
        caption: "A private callback checks whether the earlier call succeeded and restores the balance if it did not.",
      },
      keyPoints: [
        "Cross-contract calls run later, after your method has saved state.",
        "A failure in the other contract does not undo your changes.",
        "Use a private callback to check the result and roll back by hand.",
      ],
    },
    {
      title: "Roles and pausing",
      explain: [
        "A single owner account that can do everything is simple but risky. If its key is stolen, the whole contract is lost. Roles split that power: one account may only change fees, another may only pause.",
        "A role is just a stored list of accounts that the contract checks before running a method. Changing who holds a role should itself be limited to an admin.",
        "Pausing is an emergency stop. A stored flag makes user-facing methods fail while it is set, which gives the team time to respond to a bug. Keep the unpause method and withdrawals for users in mind so funds cannot be locked forever.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({})
set_paused({ paused }: { paused: boolean }): void {
  const caller = near.predecessorAccountId();
  assert(this.pausers.get(caller) !== null, "caller is not a pauser");
  this.paused = paused;
}

@call({ payableFunction: true })
deposit(): void {
  assert(!this.paused, "contract is paused");
  this.credit(near.predecessorAccountId(), near.attachedDeposit());
}`,
        caption: "Only accounts holding the pauser role can set the flag, and deposits fail while it is set.",
      },
      keyPoints: [
        "Roles limit each account to the actions it needs.",
        "A pause flag stops sensitive methods during an emergency.",
        "Protect the methods that grant roles and that pause or unpause.",
      ],
    },
  ],
};
