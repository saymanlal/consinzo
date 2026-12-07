import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-near-mod-1": [
    {
      title: "Named accounts such as alice.near",
      explain: [
        "On most chains an account is a long string of letters and digits. On NEAR an account has a readable name, such as alice.near on mainnet or alice.testnet on the test network. The name is the address you send tokens to.",
        "Names are hierarchical. The owner of alice.near can create sub-accounts such as app.alice.near, much like subdomains on the web. Each one is a separate account with its own keys and balance.",
        "There are also implicit accounts. Their name is 64 hexadecimal characters derived from a public key, and they exist as soon as someone sends them tokens.",
      ],
      example: {
        lang: "Text",
        code: `alice.near              a named account on mainnet
app.alice.near          a sub-account created by alice.near
alice.testnet           a named account on testnet
98793cd91a3f870f...     an implicit account (64 hex characters)`,
        caption: "The kinds of account name you will see on NEAR.",
      },
      keyPoints: [
        "NEAR accounts have human-readable names that act as addresses.",
        "An account can create sub-accounts under its own name.",
        "Implicit accounts are named after a public key and need no registration.",
      ],
    },
    {
      title: "Full access keys and function-call keys",
      explain: [
        "A NEAR account is not tied to one key. It holds a list of access keys, and you can add or remove keys at any time. Losing one key does not mean losing the account if another key remains.",
        "A full access key can do everything: send NEAR, deploy code, add keys or delete the account. Keep these in a wallet you trust.",
        "A function-call key is limited. It can only call certain methods on one contract, and it cannot transfer NEAR. Apps ask for such a key when you sign in, so they can send simple transactions for you without a prompt each time.",
      ],
      example: {
        lang: "JSON",
        code: `{
  "public_key": "ed25519:8hSH...",
  "access_key": {
    "permission": {
      "FunctionCall": {
        "receiver_id": "guestbook.near",
        "method_names": ["add_message"],
        "allowance": "250000000000000000000000"
      }
    }
  }
}`,
        caption: "A function-call key that may only call add_message on guestbook.near, with a limited budget for gas fees.",
      },
      keyPoints: [
        "One account can have many keys, which can be added and removed.",
        "Full access keys can do anything with the account.",
        "Function-call keys are restricted to chosen methods on one contract and cannot move NEAR.",
      ],
    },
    {
      title: "Contracts are deployed to accounts",
      explain: [
        "On NEAR a contract does not get a new, separate address. You deploy the code to an account, and that account's name becomes the contract's address. Each account holds at most one contract.",
        "The account keeps its balance, its keys and its storage. Deploying new code to the same account replaces the old code but keeps the stored data. This makes upgrades easy, and risky if the new code reads the data differently.",
        "A common practice is to create a sub-account for each contract, such as token.myapp.near. Removing all full access keys from it afterwards makes the code impossible to change.",
      ],
      example: {
        lang: "Text",
        code: `account: counter.myapp.testnet
  balance:  5 NEAR
  keys:     1 full access key
  code:     counter.wasm         <- the contract
  storage:  { "count": 3 }       <- the contract's data`,
        caption: "What a NEAR account holds once a contract has been deployed to it.",
      },
      keyPoints: [
        "A contract lives in an account, and the account name is its address.",
        "Redeploying replaces the code but keeps the existing storage.",
        "Whoever holds a full access key can replace the contract.",
      ],
    },
    {
      title: "The WebAssembly runtime",
      explain: [
        "NEAR runs contracts as WebAssembly, often shortened to Wasm. It is a compact binary format that many languages can compile to. Validators run the Wasm code in a sandbox, so a contract can only touch the chain through functions the runtime provides.",
        "Those host functions let a contract read and write its storage, see who called it, check attached tokens and start calls to other contracts.",
        "Most contracts are written in Rust, which compiles straight to Wasm. With near-sdk-js you can write TypeScript or JavaScript instead. Your code is then bundled with a small JavaScript engine into one Wasm file.",
      ],
      keyPoints: [
        "NEAR contracts are WebAssembly modules run in a sandbox.",
        "Contracts reach the chain only through host functions.",
        "Rust and JavaScript or TypeScript are the main contract languages.",
      ],
    },
  ],
  "eco-near-mod-2": [
    {
      title: "Key-value storage per account",
      explain: [
        "Each contract account has its own storage. It is a simple key-value store: you save bytes under a key and load them back later. No other contract can read or write it directly.",
        "With near-sdk-js, the fields of your contract class are saved automatically after each call. That works well for small values. For large collections, loading everything on each call would be slow and costly.",
        "The SDK provides collections such as LookupMap, UnorderedMap and Vector for this. Each stores its entries under separate keys with a short prefix, so a call only loads the entries it uses.",
      ],
      example: {
        lang: "TypeScript",
        code: `@NearBindgen({})
class Notes {
  notes = new LookupMap<string>("n");

  @call({})
  set_note({ text }: { text: string }): void {
    this.notes.set(near.predecessorAccountId(), text);
  }
  @view({})
  get_note({ account }: { account: string }): string | null {
    return this.notes.get(account);
  }
}`,
        caption: "A contract that stores one note per caller in a LookupMap with the key prefix n.",
      },
      keyPoints: [
        "Every contract account has a private key-value store.",
        "SDK collections load only the entries a call needs.",
        "Give each collection a unique prefix so keys do not clash.",
      ],
    },
    {
      title: "Storage staking",
      explain: [
        "Storing data on NEAR is not paid for with a one-time fee. Instead, an account must keep an amount of NEAR locked for as long as the data exists. This is called storage staking. The more bytes an account stores, the more NEAR is locked.",
        "For a contract, the locked tokens come from the contract's own balance. If the balance is too low, a call that adds data fails. Deleting data unlocks the tokens again.",
        "Contracts that store data for users usually ask each user to attach a deposit covering their own storage. Token contracts do this with a storage registration step.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ payableFunction: true })
add_message({ text }: { text: string }): void {
  const before = near.storageUsage();
  this.messages.push(text);
  const used = near.storageUsage() - before;

  const cost = used * near.storageByteCost();
  assert(near.attachedDeposit() >= cost, "Attach more NEAR to cover storage");
}`,
        caption: "Measuring how many bytes a call added and requiring the caller to pay for them.",
      },
      keyPoints: [
        "Stored bytes lock NEAR on the account that holds them.",
        "Deleting data releases the locked NEAR.",
        "Make users pay a deposit for the storage they cause.",
      ],
    },
    {
      title: "Gas and attached deposits",
      explain: [
        "Gas measures the work a transaction makes the network do. The caller attaches a gas amount to each function call and pays for what is used in NEAR. Gas is usually written in TGas, which is a million million gas units. Unused gas is refunded.",
        "A deposit is different. It is NEAR tokens sent along with a call and given to the contract. Amounts are whole numbers of yoctoNEAR, the smallest unit: one NEAR is 10 to the power 24 yoctoNEAR.",
        "A method only accepts a deposit if it is marked payable. Inside it, read the attached amount and decide what it pays for.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ payableFunction: true })
donate(): void {
  const donor = near.predecessorAccountId();
  const amount = near.attachedDeposit(); // bigint, in yoctoNEAR
  assert(amount > 0n, "Attach some NEAR");

  const total = this.donations.get(donor) ?? 0n;
  this.donations.set(donor, total + amount);
}`,
        caption: "A payable method that records the NEAR attached by each donor.",
      },
      keyPoints: [
        "Gas pays for computation; a deposit is a transfer of NEAR to the contract.",
        "Amounts are in yoctoNEAR and handled as bigint in TypeScript.",
        "Only methods marked payable can receive a deposit.",
      ],
    },
    {
      title: "Calls between contracts run as later receipts",
      explain: [
        "On NEAR a call from one contract to another is asynchronous. Your method does not pause and wait for an answer. It creates a receipt, a message the network delivers to the other contract in a later block.",
        "Your method finishes first and its state changes are saved. Only then does the other contract run. To use its result you register a callback: a method on your own contract that the network calls afterwards with the outcome.",
        "So one user action is spread over several steps and blocks. Each step can succeed or fail by itself, which affects how you must write safe code.",
      ],
      example: {
        lang: "TypeScript",
        code: `const TGAS = 1_000_000_000_000n;

@call({})
check_balance({ token }: { token: string }): NearPromise {
  const args = JSON.stringify({ account_id: near.currentAccountId() });
  return NearPromise.new(token)
    .functionCall("ft_balance_of", args, 0n, 10n * TGAS)
    .then(
      NearPromise.new(near.currentAccountId())
        .functionCall("on_balance", "", 0n, 10n * TGAS),
    );
}`,
        caption: "Calling another contract and scheduling a callback on this contract to receive the result.",
      },
      keyPoints: [
        "Cross-contract calls are delivered as receipts in later blocks.",
        "Your method ends and saves its state before the other contract runs.",
        "Use a callback to handle the result of the call.",
      ],
    },
  ],
  "eco-near-mod-3": [
    {
      title: "Writing a contract with near-sdk-js",
      explain: [
        "near-sdk-js lets you write a NEAR contract as a TypeScript class. The NearBindgen decorator marks the class as a contract. Its fields become the contract's stored state.",
        "Methods are marked by what they do. A view method only reads state and is free to call. A call method can change state and must be sent in a signed transaction. An initialize method sets the starting state once.",
        "Arguments arrive as one object, decoded from JSON. The near object gives access to chain information such as the caller. Build the project to produce a Wasm file ready to deploy.",
      ],
      example: {
        lang: "TypeScript",
        code: `@NearBindgen({})
class Counter {
  count = 0;

  @view({})
  get_count(): number {
    return this.count;
  }
  @call({})
  increase({ by = 1 }: { by?: number }): void {
    this.count += by;
    near.log("count is now " + this.count);
  }
}`,
        caption: "A complete counter contract with one read method and one method that changes state.",
      },
      keyPoints: [
        "A contract is a class marked with NearBindgen.",
        "view methods read state; call methods can change it.",
        "Class fields are saved to storage automatically after a call.",
      ],
    },
    {
      title: "Rust contracts and cargo-near",
      explain: [
        "Rust is the most widely used language for NEAR contracts. It produces small, fast Wasm files, and most audited production contracts are written in it. The library is called near-sdk.",
        "The structure matches the JavaScript SDK. A struct holds the state, and the near macro generates the code that loads, saves and exposes it. Methods that take a shared reference to self are views. Methods that take a mutable reference can change state.",
        "cargo-near is a Cargo extension for NEAR. It creates new projects, builds the Wasm file in a reproducible way and can deploy it.",
      ],
      example: {
        lang: "Rust",
        code: `use near_sdk::near;

#[near(contract_state)]
#[derive(Default)]
pub struct Counter {
    count: u64,
}

#[near]
impl Counter {
    pub fn get_count(&self) -> u64 { self.count }
    pub fn increase(&mut self) { self.count += 1; }
}`,
        caption: "The counter contract written in Rust with near-sdk.",
      },
      keyPoints: [
        "Rust with near-sdk is the standard choice for production contracts.",
        "The near macro handles state loading, saving and method exports.",
        "cargo-near creates, builds and deploys Rust contract projects.",
      ],
    },
    {
      title: "Testing with near-workspaces",
      explain: [
        "near-workspaces is a testing library available for JavaScript and Rust. It starts a sandbox, which is a real NEAR node running locally just for your tests.",
        "In a test you create accounts, deploy your compiled Wasm file to one of them and call its methods as different users. Because it is a real node, storage costs, gas, deposits and calls between contracts behave as they do on a live network.",
        "This makes it the right tool for integration tests, especially for callbacks and failure cases. Each test run starts from a clean chain, so tests do not affect each other.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { Worker } from "near-workspaces";

const worker = await Worker.init();
const root = worker.rootAccount;

const contract = await root.createSubAccount("counter");
await contract.deploy("./build/counter.wasm");
const alice = await root.createSubAccount("alice");

await alice.call(contract, "increase", { by: 2 });
const count = await contract.view("get_count", {});
console.assert(count === 2);

await worker.tearDown();`,
        caption: "Starting a sandbox, deploying the counter contract, calling it as alice and reading the result.",
      },
      keyPoints: [
        "near-workspaces runs tests against a local sandbox node.",
        "Tests deploy the real Wasm file and call it from test accounts.",
        "It is well suited to testing deposits, storage and cross-contract calls.",
      ],
    },
    {
      title: "Deploying to a testnet account",
      explain: [
        "Testnet is a public NEAR network where tokens have no value. It is the place to try a contract in real conditions before mainnet. Account names there end in .testnet, and a faucet gives new accounts free test tokens.",
        "Deploying means sending a transaction that puts your Wasm file on an account. You need a full access key for that account. The NEAR command line tool can create the account, store its key on your machine and deploy.",
        "After deploying, call an initialize method if the contract has one. Then try the methods from the command line or a block explorer before connecting a frontend.",
      ],
      example: {
        lang: "Bash",
        code: `# build the Wasm file (near-sdk-js project)
npm run build

# deploy it to an account you control
near deploy counter-demo.testnet ./build/counter.wasm

# read state for free, then send a transaction that changes it
near view counter-demo.testnet get_count
near call counter-demo.testnet increase '{"by": 1}' --accountId counter-demo.testnet`,
        caption: "Building a contract, deploying it to a testnet account and calling its methods with the NEAR CLI.",
      },
      keyPoints: [
        "Testnet works like mainnet but its tokens are free.",
        "Deploying needs a full access key for the target account.",
        "Initialize and try the contract right after deploying it.",
      ],
    },
  ],
  "eco-near-mod-4": [
    {
      title: "Predecessor versus signer",
      explain: [
        "A NEAR contract can ask two different questions about who is calling. The signer is the account that signed the original transaction. The predecessor is the account that called this method directly.",
        "When a user calls your contract themselves, both are the same. When the user calls contract A and A calls you, the signer is still the user but the predecessor is A.",
        "Always use the predecessor for permission checks. If you trust the signer, a malicious contract that a user is tricked into calling can call your contract and pass as that user. This is the same mistake as using tx.origin on Ethereum.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({})
withdraw_all(): NearPromise {
  // wrong: near.signerAccountId() would let any contract the owner calls pass
  const caller = near.predecessorAccountId();
  assert(caller === this.owner, "Only the owner can withdraw");

  const amount = this.withdrawable;
  this.withdrawable = 0n;
  return NearPromise.new(caller).transfer(amount);
}`,
        caption: "An owner check that uses the direct caller instead of the transaction signer.",
      },
      keyPoints: [
        "Signer: who signed the transaction. Predecessor: who called you directly.",
        "They differ whenever another contract sits in between.",
        "Check permissions against the predecessor.",
      ],
    },
    {
      title: "State is not rolled back when a later call fails",
      explain: [
        "On chains where calls are synchronous, a failure anywhere undoes the whole transaction. NEAR does not work like that. Each receipt is its own step. If your method finishes and a call it started fails later, your saved state stays as it is.",
        "Take a withdrawal. The method sets the user's balance to zero and starts a transfer. If the transfer fails, the balance is still zero and the user has lost their funds, unless you handle it.",
        "The fix is a callback that checks the result of the call. If it failed, the callback restores the earlier state.",
      ],
      example: {
        lang: "TypeScript",
        code: `@call({ privateFunction: true })
on_withdraw({ account, amount }: { account: string; amount: string }): void {
  let ok = true;
  try {
    near.promiseResult(0);
  } catch {
    ok = false;
  }
  if (!ok) {
    // the transfer failed: give the balance back
    const current = this.balances.get(account) ?? 0n;
    this.balances.set(account, current + BigInt(amount));
  }
}`,
        caption: "A callback that restores a user's balance when the transfer started earlier did not succeed.",
      },
      keyPoints: [
        "A failed cross-contract call does not undo your earlier state changes.",
        "Use a callback to detect failure and restore state yourself.",
        "Keep the contract consistent between every step.",
      ],
    },
    {
      title: "Protecting callbacks",
      explain: [
        "A callback is an ordinary public method on your contract. Unless you restrict it, anyone can call it directly at any time with any arguments. If the callback credits balances or finishes a withdrawal, that is an open door.",
        "A callback should only be callable by the contract itself. In near-sdk-js, mark it as a private function, which makes the SDK reject calls where the predecessor is not the contract's own account. In Rust the private attribute does the same.",
        "Inside the callback, read the real result of the earlier call from the runtime. Do not trust arguments that claim the call succeeded.",
      ],
      example: {
        lang: "TypeScript",
        code: `// Only this contract can call the method.
@call({ privateFunction: true })
on_balance(): void {
  // Read the real result; this throws if the earlier call failed.
  const result = near.promiseResult(0);
  const balance = BigInt(JSON.parse(result));
  this.lastSeenBalance = balance;
}`,
        caption: "A callback restricted to the contract itself that reads the actual result of the earlier call.",
      },
      keyPoints: [
        "Callbacks are public methods unless you restrict them.",
        "Mark callbacks private so only the contract can call them.",
        "Check the real promise result inside the callback.",
      ],
    },
    {
      title: "Storage costs as an attack",
      explain: [
        "Because stored data locks NEAR on the contract's account, storage can be used against you. If anyone can make your contract save data for free, an attacker can keep adding entries until the contract's balance is all locked.",
        "Once that happens, calls that need more storage fail, and the contract may be unable to pay for normal operation. Getting the tokens back means deleting the data, which the contract may not allow.",
        "Defend in three ways: require a deposit that covers the bytes each call adds, limit the size of inputs such as text and lists, and refund the deposit when a user removes their data.",
      ],
      example: {
        lang: "TypeScript",
        code: `const MAX_LENGTH = 280;

@call({ payableFunction: true })
post({ text }: { text: string }): void {
  assert(text.length <= MAX_LENGTH, "Message too long");

  const before = near.storageUsage();
  this.posts.push({ author: near.predecessorAccountId(), text });
  const cost = (near.storageUsage() - before) * near.storageByteCost();

  assert(near.attachedDeposit() >= cost, "Deposit does not cover storage");
}`,
        caption: "Limiting input size and charging the caller for the storage their message uses.",
      },
      keyPoints: [
        "Free writes let attackers lock up a contract's balance.",
        "Charge callers for the storage they add.",
        "Put a size limit on every user-supplied value that is stored.",
      ],
    },
  ],
};
