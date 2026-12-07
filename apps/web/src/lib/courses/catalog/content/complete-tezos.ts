import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-tezos-mod-1": [
    {
      title: "Michelson: a stack-based VM",
      explain: [
        "Michelson is the language that Tezos nodes actually run. It is low-level and works with a stack: instructions take values from the top of the stack and put results back.",
        "Michelson is strictly typed. Every instruction says what types it needs and what it produces, and the whole contract is type-checked before it can be deployed.",
        "A contract starts with a pair on the stack: the parameter it was called with and its current storage. It must end with a pair of a list of operations and the new storage. Most people write in a higher-level language that compiles to Michelson.",
      ],
      example: {
        lang: "Michelson",
        code: `parameter int ;
storage int ;
code { UNPAIR ;          # stack: parameter, storage
       ADD ;             # stack: parameter + storage
       NIL operation ;   # stack: empty list, sum
       PAIR }            # stack: (empty list, sum)`,
        caption: "A complete contract that adds the number it receives to the number in its storage.",
      },
      keyPoints: [
        "Michelson is the typed, stack-based language Tezos executes.",
        "Contracts are type-checked before deployment.",
        "Code takes a parameter and storage, and returns operations and new storage.",
      ],
    },
    {
      title: "User accounts that start with tz",
      explain: [
        "A user account on Tezos is controlled by a private key. Its address is derived from the matching public key and starts with tz followed by a digit, most often tz1. The digit shows which signature scheme the key uses.",
        "These are called implicit accounts, or user accounts. They hold tez, sign transactions and can call contracts. They have no code.",
        "A user account can also delegate its balance to a baker. Bakers are the validators of Tezos: they produce blocks and earn rewards. Delegating lets you share in the rewards while the tez stay in your account.",
      ],
      example: {
        lang: "Text",
        code: `tz1...   key using the Ed25519 scheme (most common)
tz2...   key using the secp256k1 scheme
tz3...   key using the P-256 scheme

All are 36 characters long, for example:
tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb`,
        caption: "The prefixes of user account addresses and what each one indicates.",
      },
      keyPoints: [
        "User accounts are controlled by a key and have addresses starting with tz.",
        "They hold tez and send transactions but contain no code.",
        "They can delegate to a baker to earn staking rewards.",
      ],
    },
    {
      title: "Contract accounts that start with KT1",
      explain: [
        "A smart contract on Tezos lives in its own kind of account, called an originated account. Its address starts with KT1. The address is generated when the contract is deployed.",
        "A contract account has three things: Michelson code, a storage value and a tez balance. It has no private key. Nobody can sign for it. It only does what its code says when someone calls it.",
        "The code cannot be changed after deployment. If a contract needs to be upgradable, that has to be designed in, for example by storing the logic as a value that an admin can replace.",
      ],
      example: {
        lang: "Text",
        code: `tz1...  user account       key: yes   code: no    storage: no
KT1...  contract account   key: no    code: yes   storage: yes

Both kinds can hold tez.`,
        caption: "The difference between the two kinds of Tezos account.",
      },
      keyPoints: [
        "Contracts have addresses that start with KT1.",
        "A contract account holds code, storage and a balance, but no key.",
        "Contract code is fixed once deployed.",
      ],
    },
    {
      title: "Tez and mutez",
      explain: [
        "Tez is the currency of Tezos, with the ticker XTZ. It pays fees, is staked by bakers and can be sent to accounts and contracts.",
        "The smallest unit is the mutez, short for micro tez. One tez is 1,000,000 mutez. On-chain amounts are always whole numbers of mutez, so there are no rounding problems with fractions.",
        "In Michelson and the languages built on it, mutez is its own type, separate from ordinary numbers. You cannot accidentally add a token count to an amount of money. Contract languages let you write amounts with a unit, such as 1tez or 500000mutez in LIGO.",
      ],
      example: {
        lang: "Text",
        code: `1 tez      = 1,000,000 mutez
0.5 tez    =   500,000 mutez
0.000001 tez =       1 mutez`,
        caption: "Converting between tez and mutez.",
      },
      keyPoints: [
        "Tez (XTZ) is the currency used for fees, staking and payments.",
        "1 tez equals 1,000,000 mutez.",
        "Money has its own type in contract code, separate from plain numbers.",
      ],
    },
  ],
  "eco-tezos-mod-2": [
    {
      title: "One typed storage value per contract",
      explain: [
        "A Tezos contract does not have a set of separate variables. It has exactly one storage value with one type. To keep several things, you make that value a record, which is a group of named fields.",
        "The type is declared in the contract and enforced by the chain. When you deploy, you must give a starting value of that type. After every call, the contract returns a new value of the same type, and that replaces the old one.",
        "Because the type is public and fixed, wallets, explorers and indexers can read and display any contract's storage without special knowledge of it.",
      ],
      example: {
        lang: "JsLIGO",
        code: `type storage = {
  owner: address,
  count: int,
  paused: bool
};

const initial_storage: storage = {
  owner: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb" as address,
  count: 0,
  paused: false
};`,
        caption: "A storage type made of three named fields, and a starting value for it.",
      },
      keyPoints: [
        "Each contract has a single storage value of a declared type.",
        "Use a record to hold several fields in that one value.",
        "Each call replaces the storage with a new value of the same type.",
      ],
    },
    {
      title: "Big maps for large tables",
      explain: [
        "A map stores values under keys, like a dictionary. With a normal map, the whole thing is part of the storage value and is loaded on every call. As it grows, every call becomes more expensive.",
        "A big map solves this. Its entries are stored separately, and only the keys a call actually reads or writes are loaded. The cost of a call stays the same however many entries exist.",
        "The trade-off is that a contract cannot loop over a big map or ask for its size. Use big maps for data that grows with users, such as balances. Use normal maps only for small, bounded sets.",
      ],
      example: {
        lang: "JsLIGO",
        code: `type storage = big_map<address, nat>;

const credit = (user: address, amount: nat, ledger: storage): storage => {
  const current = match(Big_map.find_opt(user, ledger)) {
    when (Some(balance)): balance;
    when (None()): 0n
  };
  return Big_map.update(user, Some(current + amount), ledger);
};`,
        caption: "Reading one entry from a big map, treating a missing key as zero, and writing the new balance.",
      },
      keyPoints: [
        "Normal maps are loaded in full on every call.",
        "Big maps load only the entries that are used.",
        "A contract cannot iterate over a big map.",
      ],
    },
    {
      title: "Entrypoints return operations and new storage",
      explain: [
        "An entrypoint is a function of a contract that can be called from outside. It receives a parameter and the current storage. It cannot change anything directly. It returns two things: a list of operations and the new storage.",
        "An operation is an action for the chain to carry out afterwards, such as sending tez or calling another contract.",
        "Calls to other contracts do not happen in the middle of your code. They are queued and run after your entrypoint has finished and its new storage is saved. So you never get a return value back from another contract within the same entrypoint.",
      ],
      example: {
        lang: "JsLIGO",
        code: `type storage = int;
type result = [list<operation>, storage];

@entry
const increment = (delta: int, store: storage): result =>
  [[], store + delta];

@entry
const reset = (_u: unit, _store: storage): result =>
  [[], 0];`,
        caption: "Two entrypoints that each return an empty list of operations and the new storage value.",
      },
      keyPoints: [
        "An entrypoint takes a parameter and storage and returns operations and new storage.",
        "Operations are run by the chain after the entrypoint finishes.",
        "A contract cannot read another contract's answer in the middle of a call.",
      ],
    },
    {
      title: "Gas and storage fees",
      explain: [
        "A Tezos transaction has two separate costs. The first is the fee paid to the baker who includes it. It depends on the size of the operation and on the gas it uses. Gas measures computation, and each operation has a gas limit.",
        "The second is the storage cost. When an operation makes the chain store more bytes, for example a new big map entry, the sender pays a set amount per byte. This is burned, meaning destroyed, not paid to the baker.",
        "The sender sets limits for the fee, the gas and the storage. Tools simulate the operation first to pick sensible values.",
      ],
      example: {
        lang: "Text",
        code: `Operation: add a new entry to a contract's big map

  baker fee       paid to the baker     depends on size and gas used
  storage burn    destroyed             bytes added x cost per byte

A later call that only changes the entry's value to one of the
same size adds no bytes, so it pays only the baker fee.`,
        caption: "The two parts of what a transaction costs and when the storage part applies.",
      },
      keyPoints: [
        "The baker fee covers operation size and gas.",
        "New storage is paid for per byte, and that payment is burned.",
        "Simulate an operation to set its fee, gas and storage limits.",
      ],
    },
  ],
  "eco-tezos-mod-3": [
    {
      title: "Writing a contract in LIGO",
      explain: [
        "LIGO is a language made for Tezos contracts. It compiles to Michelson. It comes in two syntaxes over the same compiler: JsLIGO, which looks like TypeScript, and CameLIGO, which looks like OCaml.",
        "A contract is a storage type plus functions marked as entrypoints. Each one takes its parameter and the storage and returns a list of operations with the new storage. To stop with an error, call failwith, which cancels the whole call.",
        "The ligo command line tool compiles your file to Michelson. It can also compile a starting storage value, which you need when you deploy.",
      ],
      example: {
        lang: "JsLIGO",
        code: `type storage = int;
type result = [list<operation>, storage];

@entry
const increment = (delta: int, store: storage): result => {
  if (delta <= 0) {
    return failwith("delta must be positive");
  }
  return [[], store + delta];
};

// compile with: ligo compile contract counter.jsligo`,
        caption: "A counter contract in JsLIGO with one entrypoint and an input check.",
      },
      keyPoints: [
        "LIGO compiles to Michelson and offers JsLIGO and CameLIGO syntaxes.",
        "Entrypoints are functions that return operations and new storage.",
        "failwith stops the call and undoes its effects.",
      ],
    },
    {
      title: "Writing a contract in SmartPy",
      explain: [
        "SmartPy lets you write Tezos contracts in a Python-like syntax. The contract code goes inside a module, and SmartPy compiles it to Michelson.",
        "A contract is a class. The constructor sets the starting storage by assigning to fields of self.data. Methods marked as entrypoints can be called from outside. They change self.data directly, and SmartPy turns that into the new storage for you.",
        "Use assert with a message to reject bad input. Values such as the caller and the amount of tez sent are available as sp.sender and sp.amount.",
      ],
      example: {
        lang: "SmartPy",
        code: `import smartpy as sp


@sp.module
def main():
    class Counter(sp.Contract):
        def __init__(self, start):
            self.data.count = start

        @sp.entrypoint
        def increment(self, delta):
            assert delta > 0, "delta must be positive"
            self.data.count += delta`,
        caption: "The counter contract in SmartPy, with storage set in the constructor and one entrypoint.",
      },
      keyPoints: [
        "SmartPy contracts are Python-style classes inside a module.",
        "Storage lives in self.data and is set in the constructor.",
        "assert rejects a call with an error message.",
      ],
    },
    {
      title: "Testing with LIGO tests and SmartPy scenarios",
      explain: [
        "Both languages have a built-in way to test contracts without a network. The tests run the contract in a simulated chain on your computer.",
        "In LIGO, tests are written in LIGO itself. A test deploys the contract in the simulator, calls its entrypoints and compares the storage with what you expect. You run them with the ligo run test command.",
        "In SmartPy, tests are called scenarios. A scenario creates the contract, calls entrypoints as different accounts and verifies conditions. You can also state that a call must fail. Running the Python file runs the scenario and compiles the contract.",
      ],
      example: {
        lang: "SmartPy",
        code: `@sp.add_test()
def test():
    scenario = sp.test_scenario("Counter", main)
    counter = main.Counter(0)
    scenario += counter

    counter.increment(5)
    scenario.verify(counter.data.count == 5)

    # a call that must be rejected
    counter.increment(0, _valid=False)`,
        caption: "A SmartPy scenario that deploys the counter, checks a good call and checks that a bad call fails.",
      },
      keyPoints: [
        "LIGO and SmartPy both include a local test framework.",
        "Tests deploy the contract in a simulator and check its storage.",
        "Test the failing cases as well as the successful ones.",
      ],
    },
    {
      title: "Originating a contract",
      explain: [
        "Origination is the Tezos word for deploying a contract. It is an operation that carries the compiled Michelson code and the starting storage value. The chain creates a new account for it and returns its KT1 address.",
        "You need a funded user account to sign the origination. It pays the baker fee and the storage cost for the bytes the contract takes up. A burn cap sets the most you are willing to pay for storage.",
        "Originate on a test network first. Test networks have faucets that give free tez. After origination, find the contract in a block explorer and check that its storage and entrypoints look right.",
      ],
      example: {
        lang: "Bash",
        code: `# compile the code and the starting storage
ligo compile contract counter.jsligo > counter.tz
ligo compile storage counter.jsligo '0'

# originate it from the account named alice
octez-client originate contract counter \\
  transferring 0 from alice \\
  running counter.tz \\
  --init '0' --burn-cap 0.5`,
        caption: "Compiling a LIGO contract and originating it with octez-client, with 0 as the starting storage.",
      },
      keyPoints: [
        "Origination deploys code with an initial storage and returns a KT1 address.",
        "The originating account pays a fee and the storage cost.",
        "Try it on a test network before mainnet.",
      ],
    },
  ],
  "eco-tezos-mod-4": [
    {
      title: "The order in which queued operations run",
      explain: [
        "When an entrypoint returns several operations, they are not run all at once, and the order matters. Tezos runs them depth-first. It takes the first operation, runs it, and then runs every operation that one produced, before moving to your second operation.",
        "So if your contract returns a call to contract B and then a payment to a user, everything B triggers happens before the payment.",
        "Do not assume that your operations run back to back. Save your final storage before returning, because it is already in place when any of them runs, and write each entrypoint so that it is safe to call at any point.",
      ],
      example: {
        lang: "Text",
        code: `Contract A returns: [ call B, pay Alice ]
Contract B returns: [ call C ]

Order of execution (depth-first):
  1. A's entrypoint   (A's new storage is saved)
  2. call B
  3. call C           <- produced by B, runs before A's next operation
  4. pay Alice`,
        caption: "Operations produced by a called contract run before the caller's remaining operations.",
      },
      keyPoints: [
        "Queued operations run depth-first.",
        "Other contracts' operations can run between two of yours.",
        "Your storage is already updated when your operations start to run.",
      ],
    },
    {
      title: "Checking who sent a callback",
      explain: [
        "Since a contract cannot get a return value from another contract, Tezos uses callbacks. Your contract asks a token contract for a balance and names one of its own entrypoints to receive the answer. The token contract then calls that entrypoint with the result.",
        "The callback entrypoint is public like any other. Anyone can call it and pass a made-up answer unless you prevent it.",
        "In the callback, check that the sender is the contract you asked. It also helps to record that a request is pending and to reject callbacks when none is. For plain reads, on-chain views are a safer choice because they return a value directly.",
      ],
      example: {
        lang: "SmartPy",
        code: `@sp.entrypoint
def receive_balance(self, balance):
    assert sp.sender == self.data.token, "not the token contract"
    assert self.data.waiting, "no request pending"
    self.data.waiting = False
    self.data.last_balance = balance`,
        caption: "A callback that only accepts an answer from the token contract, and only when one was requested.",
      },
      keyPoints: [
        "Callback entrypoints can be called by anyone.",
        "Check that the sender is the contract you queried.",
        "Prefer on-chain views when you only need to read a value.",
      ],
    },
    {
      title: "Sender versus source",
      explain: [
        "A Tezos contract can read two addresses about the current call. The source is the user account that signed the original operation. The sender is the account that called this contract directly, which may be another contract.",
        "They are equal when a user calls you directly. When a user calls contract X and X calls you, the source is still the user but the sender is X.",
        "Use the sender for every permission check. If you check the source, a malicious contract only has to get an admin to call it once. It can then call your contract, and your check will see the admin's address and let it through.",
      ],
      example: {
        lang: "SmartPy",
        code: `@sp.entrypoint
def set_admin(self, new_admin):
    # wrong: sp.source is the user who started the chain of calls
    # assert sp.source == self.data.admin

    # right: sp.sender is the account calling this contract now
    assert sp.sender == self.data.admin, "not admin"
    self.data.admin = new_admin`,
        caption: "An admin check that uses the direct caller instead of the account that started the transaction.",
      },
      keyPoints: [
        "Source: the user who signed. Sender: the direct caller.",
        "They differ whenever a contract is in between.",
        "Always check permissions against the sender.",
      ],
    },
    {
      title: "Safe arithmetic with mutez",
      explain: [
        "Amounts of tez have their own type, and the chain protects them. Adding two amounts fails if the result is too large to store. An amount can never be negative.",
        "Subtraction is the case to watch. Taking a larger amount from a smaller one has no valid result. In current Michelson, subtracting mutez gives an optional value: either the result, or nothing. Your code must handle the nothing case, usually by failing with a clear error.",
        "Division of mutez rounds down. When you split an amount, work out one share and give the remainder to the other party, so that the parts always add up to the total.",
      ],
      example: {
        lang: "JsLIGO",
        code: `const take = (balance: tez, amount: tez): tez =>
  match(balance - amount) {
    when (Some(rest)): rest;
    when (None()): failwith("not enough balance")
  };`,
        caption: "Subtracting one tez amount from another and failing clearly when the balance is too small.",
      },
      keyPoints: [
        "mutez amounts cannot be negative, and overflow fails.",
        "Subtraction returns an optional result that you must handle.",
        "When splitting amounts, pay out the remainder so nothing is lost.",
      ],
    },
  ],
};
