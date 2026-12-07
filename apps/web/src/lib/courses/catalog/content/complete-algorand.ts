import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-algorand-mod-1": [
    {
      title: "The Algorand Virtual Machine",
      explain: [
        "The Algorand Virtual Machine, or AVM, is the part of every Algorand node that runs smart contract code. It executes a low-level language called TEAL and works with a stack: values are pushed on, and operations take them off and push results.",
        "A program's job is to approve or reject a transaction. If it finishes with a non-zero value, the transaction is approved. If it fails or returns zero, the transaction is rejected and nothing changes.",
        "Each program has a fixed budget of computation, so it always finishes quickly. You rarely write TEAL by hand. You write Python or TypeScript and compile it.",
      ],
      example: {
        lang: "TEAL",
        code: `#pragma version 10
int 2
int 3
+          // stack now holds 5
int 5
==         // stack now holds 1 (true)
return     // approve`,
        caption: "A tiny TEAL program showing how values are pushed on the stack and combined.",
      },
      keyPoints: [
        "The AVM is a stack machine that runs TEAL.",
        "A program approves or rejects the transaction it is run for.",
        "Programs have a strict computation budget.",
      ],
    },
    {
      title: "Accounts, ALGO and microAlgos",
      explain: [
        "An Algorand account is a key pair. Its public address is a string of 58 letters and digits. The private key signs transactions, and wallets usually show it as a 25-word phrase.",
        "ALGO is the chain's own currency. It pays transaction fees. On-chain, amounts are whole numbers of microAlgos, the smallest unit. One ALGO is 1,000,000 microAlgos.",
        "Every account must keep a minimum balance to exist on the chain. The base minimum is 0.1 ALGO. A transaction that would take an account below its minimum is rejected. The minimum rises as the account holds more assets or data.",
      ],
      example: {
        lang: "Text",
        code: `1 ALGO       = 1,000,000 microAlgos
0.1 ALGO     =   100,000 microAlgos   (base minimum balance)
0.001 ALGO   =     1,000 microAlgos   (minimum transaction fee)`,
        caption: "ALGO amounts and their value in microAlgos, the unit used in code.",
      },
      keyPoints: [
        "Addresses are 58 characters and controlled by a private key.",
        "1 ALGO equals 1,000,000 microAlgos.",
        "Accounts must stay above a minimum balance.",
      ],
    },
    {
      title: "Algorand Standard Assets",
      explain: [
        "An Algorand Standard Asset, or ASA, is a token created with a feature built into the chain. You do not write a token contract. One asset creation transaction sets the name, total supply and number of decimals, and the chain gives the asset a numeric ID.",
        "Balances are tracked by the chain itself, and transfers use a standard asset transfer transaction. Both fungible tokens and NFTs are made this way.",
        "An account must opt in to an asset before it can receive it. Opting in is a zero-amount transfer of that asset to yourself. This stops people from filling your account with tokens you did not ask for.",
      ],
      example: {
        lang: "Text",
        code: `Asset creation transaction
  total        1,000,000
  decimals     2
  unit name    GOLD
  asset name   Gold Token
  manager      address that may change the settings below
  freeze       address that may freeze holdings (optional)
  clawback     address that may take tokens back (optional)

Result: a new asset ID`,
        caption: "The main fields set when an asset is created.",
      },
      keyPoints: [
        "ASAs are tokens provided by the chain, with no contract needed.",
        "Each asset is identified by a numeric asset ID.",
        "An account must opt in before it can hold an asset.",
      ],
    },
    {
      title: "Applications and app IDs",
      explain: [
        "A smart contract on Algorand is called an application. It is created with a transaction that carries two programs. The approval program holds the main logic. The clear state program runs when a user removes the app from their account.",
        "When the app is created, the chain gives it a numeric application ID, or app ID. Users call the app by sending an application call transaction that names this ID.",
        "Every app also has its own account, with an address derived from the app ID. The app can hold ALGO and assets there and send them using inner transactions, which are transactions issued by the contract's code.",
      ],
      example: {
        lang: "Python",
        code: `from algopy import ARC4Contract, Global, UInt64, arc4


class Info(ARC4Contract):
    @arc4.abimethod(readonly=True)
    def app_id(self) -> UInt64:
        return Global.current_application_id.id

    @arc4.abimethod(readonly=True)
    def app_address(self) -> arc4.Address:
        return arc4.Address(Global.current_application_address)`,
        caption: "A contract that reports its own app ID and the address of its app account.",
      },
      keyPoints: [
        "An application has an approval program and a clear state program.",
        "Apps are identified by a numeric app ID.",
        "Each app has an account that can hold and send funds.",
      ],
    },
  ],
  "eco-algorand-mod-2": [
    {
      title: "Global state and local state",
      explain: [
        "An application can store data in key-value pairs. Global state belongs to the app as a whole. There is one copy, and anyone can read it.",
        "Local state is stored per account. Each account that opts in to the app gets its own small set of values, kept in that account.",
        "Both are limited in size, and the number of values is fixed when the app is created. The user pays the minimum balance for their local state, and they can clear it at any time, so do not keep data there that the app cannot afford to lose.",
      ],
      example: {
        lang: "Python",
        code: `from algopy import ARC4Contract, LocalState, Txn, UInt64, arc4

class Points(ARC4Contract):
    def __init__(self) -> None:
        self.total = UInt64(0)             # global state
        self.points = LocalState(UInt64)   # local state, one value per account

    @arc4.abimethod(allow_actions=["OptIn"])
    def join(self) -> None:
        self.points[Txn.sender] = UInt64(0)
    @arc4.abimethod
    def earn(self) -> None:
        self.points[Txn.sender] += 1
        self.total += 1`,
        caption: "One global counter shared by everyone and one local counter for each account that opted in.",
      },
      keyPoints: [
        "Global state: one copy for the whole app.",
        "Local state: one copy per opted-in account, stored in that account.",
        "Users can clear their local state whenever they want.",
      ],
    },
    {
      title: "Box storage",
      explain: [
        "Global and local state are small. For more data, an application can use boxes. A box is a named piece of storage that belongs to the app. Each can hold far more than a state value.",
        "Boxes suit data that grows with the number of users, such as a balance per address. A box map stores one box per key.",
        "Two rules apply. Creating a box raises the minimum balance of the app's account, so the app must be funded first. And a transaction must list the boxes it will touch in advance, which lets nodes load them before running the code.",
      ],
      example: {
        lang: "Python",
        code: `from algopy import Account, ARC4Contract, BoxMap, Txn, UInt64, arc4


class Ledger(ARC4Contract):
    def __init__(self) -> None:
        self.balances = BoxMap(Account, UInt64)

    @arc4.abimethod
    def credit(self, amount: UInt64) -> None:
        current = self.balances.get(Txn.sender, default=UInt64(0))
        self.balances[Txn.sender] = current + amount`,
        caption: "A box map that keeps one balance per account in its own box.",
      },
      keyPoints: [
        "Boxes give an app larger and more flexible storage.",
        "Each box increases the app account's minimum balance.",
        "Transactions must declare which boxes they will access.",
      ],
    },
    {
      title: "Atomic transaction groups",
      explain: [
        "Algorand lets you bundle up to 16 transactions into a group. The group is atomic: either every transaction in it succeeds, or none of them takes effect. The transactions can come from different senders, each signing their own.",
        "This is how safe exchanges are built without trusting anyone. Alice's payment to Bob and Bob's asset transfer to Alice go in one group, so neither can happen alone.",
        "Contracts use groups all the time. A typical call is a payment to the app followed by an app call. The contract inspects the payment in the same group to confirm the amount and receiver before acting.",
      ],
      example: {
        lang: "Python",
        code: `from algopy import ARC4Contract, Global, UInt64, arc4, gtxn


class Shop(ARC4Contract):
    def __init__(self) -> None:
        self.price = UInt64(1_000_000)
        self.sold = UInt64(0)

    @arc4.abimethod
    def buy(self, payment: gtxn.PaymentTransaction) -> None:
        assert payment.receiver == Global.current_application_address
        assert payment.amount == self.price
        self.sold += 1`,
        caption: "A method that requires a payment transaction in the same group and checks where it goes and how much it is.",
      },
      keyPoints: [
        "A group of up to 16 transactions succeeds or fails as one.",
        "Groups make swaps and pay-then-call flows safe.",
        "Contracts read the other transactions in the group to verify them.",
      ],
    },
    {
      title: "Fees and minimum balances",
      explain: [
        "Every transaction pays a fee in ALGO. When the network is not congested this is a small flat minimum of 0.001 ALGO, whatever the transaction does. There is no gas price to bid.",
        "Fees can be pooled inside a group: one transaction may pay more to cover others that pay nothing. This also covers inner transactions sent by a contract, so the caller can pay for the contract's outgoing transfers.",
        "Separate from fees, storage is paid for through minimum balances. Each asset an account holds, each app it opts in to and each box an app creates raises the minimum that account must keep. Removing them lowers it again.",
      ],
      example: {
        lang: "Text",
        code: `Group of 2 transactions + 1 inner transaction
  payment to app      fee 0.003 ALGO   (covers all three)
  app call            fee 0
    inner payment     fee 0

Total fee needed: 3 x 0.001 ALGO = 0.003 ALGO`,
        caption: "Fee pooling: one transaction pays the minimum fee for the whole group and an inner transaction.",
      },
      keyPoints: [
        "The minimum fee is 0.001 ALGO per transaction.",
        "Fees can be pooled across a group and its inner transactions.",
        "Storage is paid for by keeping a higher minimum balance.",
      ],
    },
  ],
  "eco-algorand-mod-3": [
    {
      title: "Starting a project with AlgoKit",
      explain: [
        "AlgoKit is the official toolkit for building on Algorand. It is a command line tool that sets up projects from templates and runs the commands you need during development.",
        "Running algokit init asks a few questions, such as which language to use, and creates a project with a sample contract, tests and deployment code already wired together.",
        "AlgoKit also manages LocalNet, a private Algorand network that runs on your machine in Docker. It comes with funded accounts, so you can deploy and call contracts instantly and for free.",
      ],
      example: {
        lang: "Bash",
        code: `# create a project from a template (answer the prompts)
algokit init

# start the local network (needs Docker)
algokit localnet start

# inside the project: compile the contracts
algokit project run build`,
        caption: "Creating a project, starting LocalNet and building the contracts with AlgoKit.",
      },
      keyPoints: [
        "AlgoKit creates projects and runs build, test and deploy tasks.",
        "Templates include a sample contract, tests and deploy code.",
        "LocalNet is a private network for fast local development.",
      ],
    },
    {
      title: "Writing contracts in Algorand Python",
      explain: [
        "Algorand Python lets you write contracts in a subset of Python with type hints. A compiler called PuyaPy turns it into TEAL. The code looks like normal Python but uses AVM types such as UInt64 and Bytes instead of int and str.",
        "A contract is a class. Values assigned to self in the constructor become global state. Methods marked as ABI methods can be called from outside. ABI stands for application binary interface, the standard that describes how to call a contract's methods.",
        "Not all Python features are available, because everything must compile to the AVM. The compiler tells you when you use something unsupported.",
      ],
      example: {
        lang: "Python",
        code: `from algopy import ARC4Contract, UInt64, arc4


class Counter(ARC4Contract):
    def __init__(self) -> None:
        self.count = UInt64(0)

    @arc4.abimethod
    def increment(self) -> UInt64:
        self.count += 1
        return self.count`,
        caption: "A counter contract with one global state value and one callable method.",
      },
      keyPoints: [
        "Algorand Python is typed Python compiled to TEAL by PuyaPy.",
        "A contract is a class; values on self are stored state.",
        "ABI methods are the public functions of the contract.",
      ],
    },
    {
      title: "How code compiles to TEAL",
      explain: [
        "The AVM only understands TEAL. Whatever high-level language you use, the compiler produces two TEAL programs: the approval program and the clear state program. The build also writes an app spec, a JSON file that describes the contract's methods for client code.",
        "TEAL is then assembled into bytecode, and that bytecode is what is stored on-chain when the application is created.",
        "You do not need to write TEAL, but being able to read it helps. It is what auditors review and what a block explorer shows, and it is where you look when something behaves unexpectedly.",
      ],
      example: {
        lang: "TEAL",
        code: `#pragma version 10
txn ApplicationID
bz create            // app ID is 0 while the app is being created
byte "count"
dup
app_global_get       // load the current count
int 1
+
app_global_put       // save count + 1
int 1
return
create:
int 1
return`,
        caption: "Hand-written TEAL for a counter: approve creation, otherwise add one to a global value.",
      },
      keyPoints: [
        "Every contract becomes an approval program and a clear state program in TEAL.",
        "TEAL is assembled to the bytecode stored on-chain.",
        "Reading TEAL helps with debugging and audits.",
      ],
    },
    {
      title: "Testing and deploying on a local network",
      explain: [
        "There are two levels of testing. Unit tests run your Algorand Python code directly in normal Python, using a testing library that imitates the AVM. They are fast and good for checking logic.",
        "Integration tests deploy the compiled contract to LocalNet and call it through a generated client, a class built from the app spec with one method per contract method. This checks the real compiled program, fees and state.",
        "Deployment uses the same client code. A deploy script creates the application and funds its account if needed. Run it against LocalNet first, then against TestNet, then MainNet.",
      ],
      example: {
        lang: "Python",
        code: `from algopy_testing import algopy_testing_context

from smart_contracts.counter.contract import Counter


def test_increment() -> None:
    with algopy_testing_context():
        contract = Counter()
        assert contract.increment() == 1
        assert contract.increment() == 2

# then deploy to the local network from the project folder:
#   algokit project deploy localnet`,
        caption: "A unit test that runs the contract class in plain Python, and the command that deploys it to LocalNet.",
      },
      keyPoints: [
        "Unit tests run contract code in Python without a network.",
        "Integration tests call the deployed contract on LocalNet.",
        "Deploy to LocalNet and TestNet before MainNet.",
      ],
    },
  ],
  "eco-algorand-mod-4": [
    {
      title: "The RekeyTo field",
      explain: [
        "Algorand accounts can be rekeyed. Rekeying keeps the address the same but changes which key is allowed to sign for it. It is done by setting the RekeyTo field on any transaction from that account.",
        "This is useful for rotating keys. It is also dangerous. If code approves a transaction without looking at this field, an attacker can include a rekey to their own address and take over the account for good.",
        "The risk is highest for smart signatures, which are programs that sign transactions for an account, and for contracts that check transactions in a group. Require RekeyTo to be the zero address unless you intend a rekey.",
      ],
      example: {
        lang: "Python",
        code: `@arc4.abimethod
def deposit(self, payment: gtxn.PaymentTransaction) -> None:
    assert payment.receiver == Global.current_application_address
    assert payment.rekey_to == Global.zero_address, "rekey not allowed"
    self.deposited += payment.amount`,
        caption: "Checking that a grouped payment does not also rekey the sender's account.",
      },
      keyPoints: [
        "RekeyTo hands signing control of an account to another address.",
        "Unchecked, it lets an attacker take over an account.",
        "Require it to be the zero address in transactions you approve.",
      ],
    },
    {
      title: "CloseRemainderTo and AssetCloseTo",
      explain: [
        "A payment transaction has an optional CloseRemainderTo field. If it is set, then after the payment the entire remaining ALGO balance of the sender is sent to that address and the account is closed.",
        "Asset transfers have a matching field, AssetCloseTo. It sends all remaining units of that asset to the given address and removes the asset from the sender's account.",
        "Both are meant for cleanly emptying an account. In logic that approves transactions, they are a way to drain everything: a payment of one microAlgo can carry a close field that moves the whole balance. Check that both fields are the zero address.",
      ],
      example: {
        lang: "Python",
        code: `@arc4.abimethod
def swap(self, pay: gtxn.PaymentTransaction, asset: gtxn.AssetTransferTransaction) -> None:
    assert pay.close_remainder_to == Global.zero_address
    assert asset.asset_close_to == Global.zero_address
    # ... continue with the swap checks`,
        caption: "Rejecting grouped transactions that try to close out an account's ALGO or asset balance.",
      },
      keyPoints: [
        "CloseRemainderTo sends all remaining ALGO to another address.",
        "AssetCloseTo does the same for one asset.",
        "Require both to be the zero address unless closing is intended.",
      ],
    },
    {
      title: "Checking group size and order",
      explain: [
        "When a contract relies on other transactions in its group, it must be precise about which ones. Each transaction has a position in the group, called its index, and the group has a size.",
        "If the code reads a payment at a fixed index but does not check the rest, an attacker can add extra transactions around it. They might call your app twice in one group and point both calls at the same single payment, getting paid for twice.",
        "Fix the shape of the group: check its size, or use method arguments that are transactions, which tie each call to the transaction just before it.",
      ],
      example: {
        lang: "Python",
        code: `@arc4.abimethod
def buy(self, payment: gtxn.PaymentTransaction) -> None:
    # exactly two transactions: the payment, then this call
    assert Global.group_size == 2
    assert payment.group_index == 0
    assert Txn.group_index == 1
    assert payment.receiver == Global.current_application_address
    assert payment.amount == self.price`,
        caption: "Pinning down the exact size and order of the group before trusting the payment.",
      },
      keyPoints: [
        "Attackers can add or reorder transactions in a group.",
        "Check the group size and the position of each transaction you rely on.",
        "Never let one payment satisfy two app calls.",
      ],
    },
    {
      title: "Checking who the sender is",
      explain: [
        "Every transaction has a sender, the account it comes from. For an app call, this is who is calling your contract. The chain guarantees the sender authorized the transaction.",
        "Admin actions such as changing a price, withdrawing funds, or updating or deleting the app must compare the sender with a stored admin address or the app's creator. By default, update and delete calls should be rejected unless you have a clear reason to allow them.",
        "Also check the sender of grouped transactions. A payment in the group proves little if it was sent by someone other than the caller you are about to credit.",
      ],
      example: {
        lang: "Python",
        code: `@arc4.abimethod
def set_price(self, new_price: UInt64) -> None:
    assert Txn.sender == Global.creator_address, "only the creator"
    self.price = new_price

@arc4.abimethod
def deposit(self, payment: gtxn.PaymentTransaction) -> None:
    assert payment.sender == Txn.sender, "payment must come from the caller"
    assert payment.receiver == Global.current_application_address`,
        caption: "An admin method limited to the app creator, and a deposit that must be paid by the caller.",
      },
      keyPoints: [
        "Txn.sender tells you who is calling the app.",
        "Restrict admin, update and delete actions to a known address.",
        "Check the sender of grouped payments as well as the app call.",
      ],
    },
  ],
};
