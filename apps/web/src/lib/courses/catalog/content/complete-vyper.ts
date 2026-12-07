import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "vyper-mod-1": [
    {
      title: "File layout and the version pragma",
      explain: [
        "A Vyper contract is one file ending in .vy. There is no contract keyword and there are no curly braces: the file is the contract, and indentation marks blocks, as in Python.",
        "The first line is normally a version pragma. This is a comment that tells the compiler which Vyper versions may build the file, and the compiler refuses to run if its version does not match.",
        "After the pragma, the usual order is imports and interfaces, events, state variables, the constructor and then the functions. The examples in this course use Vyper 0.4 syntax.",
      ],
      example: {
        lang: "Vyper",
        code: `# pragma version ~=0.4.0

greeting: public(String[64])

@deploy
def __init__():
    self.greeting = "hello"

@external
def set_greeting(new_greeting: String[64]):
    self.greeting = new_greeting`,
        caption: "A complete Vyper contract with a pragma, one state variable, a constructor and one function.",
      },
      keyPoints: [
        "One .vy file is one contract.",
        "Indentation defines blocks, as in Python.",
        "The version pragma makes the compiler reject unsupported versions.",
      ],
    },
    {
      title: "Integers, bool, address and bytes32",
      explain: [
        "Every Vyper variable has a fixed type that you must write out. uint256 is an unsigned 256-bit integer and the default choice for amounts. int256 is the signed version, and smaller sizes such as uint8 exist too.",
        "bool is True or False, written with capital letters. address is a 20-byte Ethereum address, and it has members such as balance. bytes32 is exactly 32 bytes and is commonly used for hashes.",
        "Vyper does not convert between types on its own. To change a type you call convert, which reverts if the value does not fit.",
      ],
      example: {
        lang: "Vyper",
        code: `count: uint256
delta: int256
active: bool
owner: address
data_hash: bytes32

@external
def record(data: Bytes[100], small: uint8):
    self.data_hash = keccak256(data)
    self.count += convert(small, uint256)
    self.active = True
    self.owner = msg.sender`,
        caption: "State variables of each basic type, with an explicit conversion from uint8 to uint256.",
      },
      keyPoints: [
        "All variables are typed, and uint256 is the usual integer.",
        "bytes32 holds a fixed 32 bytes, such as a hash.",
        "Type changes must be written with convert.",
      ],
    },
    {
      title: "Bounded strings and DynArray",
      explain: [
        "In Vyper, anything with a variable length must declare its maximum size. String[64] is text of at most 64 characters. Bytes[100] is raw data of at most 100 bytes. DynArray[uint256, 10] is a list that can hold up to 10 numbers.",
        "The limit exists so that the gas cost of handling the value has a known upper bound. A call that tries to go past the limit reverts.",
        "A DynArray supports append and pop, and len gives its current length. Loops over an array are bounded in the same way, so a loop can never run without limit.",
      ],
      example: {
        lang: "Vyper",
        code: `name: public(String[32])
scores: public(DynArray[uint256, 10])

@external
def add_score(score: uint256):
    self.scores.append(score)   # reverts if 10 are already stored

@view
@external
def total() -> uint256:
    result: uint256 = 0
    for s: uint256 in self.scores:
        result += s
    return result`,
        caption: "A list capped at ten items, with a loop whose length is bounded by the same cap.",
      },
      keyPoints: [
        "Strings, byte arrays and lists always declare a maximum size.",
        "Going past the maximum reverts the call.",
        "Bounded sizes keep gas use predictable.",
      ],
    },
    {
      title: "Constants and immutables",
      explain: [
        "A constant is a value fixed in the source code. The compiler pastes it wherever it is used, so it takes no storage and costs almost nothing to read. Use constants for limits, fee rates and other numbers that never change.",
        "An immutable is set once in the constructor and can never change after that. It is stored in the contract's code rather than in storage, so reading it is also cheap. Use immutables for values known only at deployment, such as the address of a token.",
        "Both are written in capital letters and are used without the self prefix.",
      ],
      example: {
        lang: "Vyper",
        code: `MAX_FEE_BPS: constant(uint256) = 500
TOKEN: public(immutable(address))

fee_bps: public(uint256)

@deploy
def __init__(token_address: address):
    TOKEN = token_address

@external
def set_fee(new_fee: uint256):
    assert new_fee <= MAX_FEE_BPS, "fee too high"
    self.fee_bps = new_fee`,
        caption: "A constant fee limit set in the source and an immutable token address set at deployment.",
      },
      keyPoints: [
        "Constants are fixed at compile time.",
        "Immutables are set once in the constructor.",
        "Neither uses a storage slot, so both are cheap to read.",
      ],
    },
  ],
  "vyper-mod-2": [
    {
      title: "Storage variables and self",
      explain: [
        "Storage variables are declared at the top level of the file. They hold the contract's permanent state on the chain. Inside a function you reach them through self, as in self.owner. A name without self is a local variable that disappears when the function ends.",
        "Wrapping a type in public creates a read function with the same name, so other contracts and apps can read the value.",
        "A HashMap is a key to value table. Every possible key already exists and starts at the zero value of its type, so reading a key that was never written returns zero.",
      ],
      example: {
        lang: "Vyper",
        code: `owner: public(address)
balances: public(HashMap[address, uint256])

@payable
@external
def deposit():
    self.balances[msg.sender] += msg.value

@view
@external
def my_balance() -> uint256:
    amount: uint256 = self.balances[msg.sender]   # local variable
    return amount`,
        caption: "Storage is read and written through self, while amount is a temporary local variable.",
      },
      keyPoints: [
        "Storage variables are always accessed through self.",
        "public adds an automatic getter.",
        "HashMap keys that were never set read as zero.",
      ],
    },
    {
      title: "The @external, @internal, @view and @payable decorators",
      explain: [
        "A decorator is a line starting with an at sign above a function. It tells the compiler how the function may be used.",
        "@external means the function can be called from outside the contract, by users and other contracts. @internal means only this contract's own code can call it. From Vyper 0.4, a function with no visibility decorator is internal.",
        "@view promises the function does not change state, so it can be called without a transaction. @payable lets the function receive ETH. Without it, a call that sends ETH reverts.",
      ],
      example: {
        lang: "Vyper",
        code: `total: public(uint256)
@internal
def _add(amount: uint256):
    self.total += amount

@payable
@external
def donate():
    self._add(msg.value)

@view
@external
def is_funded() -> bool:
    return self.total > 0`,
        caption: "An internal helper, an external function that accepts ETH, and a read-only view function.",
      },
      keyPoints: [
        "@external functions form the contract's public interface.",
        "@view functions cannot change state.",
        "Only @payable functions can receive ETH.",
      ],
    },
    {
      title: "The constructor: __init__",
      explain: [
        "The constructor is a function named __init__. It runs exactly once, when the contract is deployed, and is never callable again. Its job is to set the starting state, such as the owner and any immutables.",
        "In Vyper 0.4 the constructor carries the @deploy decorator. Older versions used @external for it.",
        "Arguments to __init__ are supplied by whoever deploys the contract. msg.sender inside the constructor is the deployer, which is why it is the usual place to record the owner.",
      ],
      example: {
        lang: "Vyper",
        code: `owner: public(address)
name: public(String[32])
CAP: public(immutable(uint256))

@deploy
def __init__(initial_name: String[32], cap: uint256):
    self.owner = msg.sender
    self.name = initial_name
    CAP = cap`,
        caption: "The constructor records the deployer as owner and sets a name and an immutable cap.",
      },
      keyPoints: [
        "__init__ runs once at deployment.",
        "Vyper 0.4 marks it with @deploy.",
        "Use it to set the owner, immutables and starting values.",
      ],
    },
    {
      title: "Events and the log statement",
      explain: [
        "An event is a record written to the transaction log. Contracts cannot read logs, but wallets, explorers and apps can, and logs are much cheaper than storage. They are how the outside world follows what a contract did.",
        "You declare an event with its fields near the top of the file. Marking a field as indexed lets apps search for events by that value. An event can have up to three indexed fields.",
        "The log statement emits the event. Recent Vyper versions write the fields as keyword arguments, which makes it hard to mix up their order.",
      ],
      example: {
        lang: "Vyper",
        code: `event Deposit:
    sender: indexed(address)
    amount: uint256

balances: HashMap[address, uint256]

@payable
@external
def deposit():
    self.balances[msg.sender] += msg.value
    log Deposit(sender=msg.sender, amount=msg.value)`,
        caption: "An event with one indexed field is declared and then emitted after the state change.",
      },
      keyPoints: [
        "Events are for off-chain readers and cost less than storage.",
        "indexed fields can be searched and filtered.",
        "Emit an event with the log statement after each important change.",
      ],
    },
  ],
  "vyper-mod-3": [
    {
      title: "Interfaces and external calls",
      explain: [
        "To call another contract, Vyper needs to know that contract's functions. An interface lists them with their arguments, return types and whether they change state. You can write your own or import standard ones that ship with the compiler, such as IERC20.",
        "You wrap an address in the interface type and then call a function on it. Vyper 0.4 makes every such call stand out: extcall is used for calls that may change state and staticcall for read-only calls.",
        "An external call hands control to code you did not write, so finish your own state updates before making it.",
      ],
      example: {
        lang: "Vyper",
        code: `from ethereum.ercs import IERC20

token: public(IERC20)   # set in the constructor as IERC20(some_address)

@view
@external
def held() -> uint256:
    return staticcall self.token.balanceOf(self)

@external
def sweep(to: address, amount: uint256):
    assert extcall self.token.transfer(to, amount, default_return_value=True)`,
        caption: "A read-only call with staticcall and a state-changing call with extcall through the built-in ERC-20 interface.",
      },
      keyPoints: [
        "An interface describes the functions of another contract.",
        "extcall and staticcall make external calls easy to spot in a review.",
        "Update your own state before calling out.",
      ],
    },
    {
      title: "Writing an ERC-20 in Vyper",
      explain: [
        "ERC-20 is the standard interface for fungible tokens on Ethereum, meaning tokens where every unit is the same. Wallets and exchanges expect a fixed set of functions and events, so a token must match them exactly.",
        "The state is small: a map of balances, a nested map of allowances, and a total supply. An allowance is permission for another address to spend some of your tokens. transfer moves your own tokens, approve sets an allowance, and transferFrom spends one.",
        "Subtraction reverts on underflow in Vyper, so sending more than you hold fails without an extra check.",
      ],
      example: {
        lang: "Vyper",
        code: `event Transfer:
    sender: indexed(address)
    receiver: indexed(address)
    value: uint256
balanceOf: public(HashMap[address, uint256])
allowance: public(HashMap[address, HashMap[address, uint256]])
totalSupply: public(uint256)

@external
def transfer(to: address, amount: uint256) -> bool:
    self.balanceOf[msg.sender] -= amount   # reverts if too low
    self.balanceOf[to] += amount
    log Transfer(sender=msg.sender, receiver=to, value=amount)
    return True`,
        caption: "The core state of an ERC-20 token and its transfer function.",
      },
      keyPoints: [
        "An ERC-20 needs balances, allowances and a total supply.",
        "Function and event names must match the standard exactly.",
        "Built-in underflow checks stop overspending.",
      ],
    },
    {
      title: "Reusing code with modules",
      explain: [
        "Vyper has no inheritance. Since version 0.4 it reuses code through modules instead. A module is simply another .vy file that you import by name.",
        "If the module has its own storage, your contract must say so with an initializes line and call the module's constructor from its own. You then call the module's functions with the module name in front, so a reader always sees where the code comes from.",
        "A module's external functions are not exposed automatically. You list the ones you want in an exports line. Nothing appears in your contract unless your file names it.",
      ],
      example: {
        lang: "Vyper",
        code: `import ownable
initializes: ownable
exports: ownable.owner

fee: public(uint256)

@deploy
def __init__():
    ownable.__init__()

@external
def set_fee(new_fee: uint256):
    ownable._check_owner()
    self.fee = new_fee`,
        caption: "A contract imports a module from an ownable.vy file beside it, initialises its storage, exposes its owner getter and uses its check.",
      },
      keyPoints: [
        "Modules replace inheritance in Vyper 0.4 and later.",
        "initializes sets up a module's storage; exports exposes its functions.",
        "Module calls are always written with the module name, so nothing is hidden.",
      ],
    },
    {
      title: "What Vyper leaves out and why",
      explain: [
        "Vyper is built on the idea that contract code should be easy to audit, which means easy for a reviewer to read and reason about. Features that make code harder to follow are left out on purpose.",
        "There is no class inheritance and there are no modifiers, because both can hide logic far from the function you are reading. There is no function overloading, no operator overloading and no inline assembly. Recursion is not allowed, and loops must have a fixed upper bound.",
        "The cost is some repeated code and less room for low-level gas tricks. The gain is that a function reads from top to bottom with few surprises.",
      ],
      keyPoints: [
        "Vyper chooses readability and auditability over features.",
        "No inheritance, modifiers, overloading, inline assembly or recursion.",
        "Checks are written inside each function, where the reader can see them.",
      ],
    },
  ],
  "vyper-mod-4": [
    {
      title: "Testing with Titanoboa and pytest",
      explain: [
        "Titanoboa, imported as boa, is a Vyper interpreter written in Python. It compiles and runs your contract inside a Python process, with no separate node to start. pytest is the standard Python test runner: it finds functions whose names start with test_ and runs them.",
        "boa.load deploys a contract file and returns an object whose methods are the contract's functions. You can act as another address with prank and assert that a call fails with reverts.",
        "Because tests are plain Python, you can use loops, fixtures and any Python library to build test data.",
      ],
      example: {
        lang: "Python",
        code: `import boa

def test_only_owner_can_set_fee():
    vault = boa.load("vault.vy")
    stranger = boa.env.generate_address()

    vault.set_fee(100)
    assert vault.fee() == 100

    with boa.env.prank(stranger):
        with boa.reverts():
            vault.set_fee(200)`,
        caption: "A pytest test deploys a contract with Titanoboa, calls it as the owner, then checks a stranger is rejected.",
      },
      keyPoints: [
        "Titanoboa runs Vyper contracts directly inside Python.",
        "pytest collects and runs functions named test_.",
        "Use prank to change the caller and reverts to expect a failure.",
      ],
    },
    {
      title: "Built-in overflow and bounds checks",
      explain: [
        "Vyper checks arithmetic for you. If an addition, subtraction or multiplication would go past the limits of its type, the transaction reverts. Division by zero reverts too. A balance can never wrap around to a huge number.",
        "Array access is also checked. Reading an index beyond the current length reverts, and so does appending past the maximum size or converting a value into a type that cannot hold it.",
        "Unchecked versions such as unsafe_add exist for rare cases where you have already proven the result is safe. Treat every use of them as something a reviewer must examine.",
      ],
      example: {
        lang: "Vyper",
        code: `balances: HashMap[address, uint256]
queue: DynArray[address, 100]

@external
def spend(amount: uint256):
    # Reverts if amount is larger than the balance.
    self.balances[msg.sender] -= amount

@view
@external
def at(i: uint256) -> address:
    # Reverts if i is not below the current length.
    return self.queue[i]`,
        caption: "Both functions rely on checks that the compiler adds automatically.",
      },
      keyPoints: [
        "Overflow, underflow and division by zero revert.",
        "Out-of-range array access reverts.",
        "The unsafe_ functions skip checks and need careful review.",
      ],
    },
    {
      title: "The @nonreentrant decorator",
      explain: [
        "Reentrancy happens when your contract calls another contract and that contract calls back into yours before the first call has finished. If your state is not yet updated, the attacker can repeat an action, such as withdrawing twice.",
        "The @nonreentrant decorator puts a lock around a function. While any guarded function is running, a call into any guarded function of the same contract reverts. In Vyper 0.4 it is one lock for the whole contract and takes no argument.",
        "Still write functions in the safe order: check conditions, update your state, then make the external call. The lock is a backup, not a replacement.",
      ],
      example: {
        lang: "Vyper",
        code: `balances: public(HashMap[address, uint256])

@nonreentrant
@external
def withdraw():
    amount: uint256 = self.balances[msg.sender]
    assert amount > 0, "nothing to withdraw"
    self.balances[msg.sender] = 0   # update state first
    send(msg.sender, amount)        # then send ETH`,
        caption: "A withdrawal that is both locked against reentry and ordered so state changes before ETH is sent.",
      },
      keyPoints: [
        "@nonreentrant blocks calls back into guarded functions.",
        "Guard every function that shares state with one making external calls.",
        "Keep the order checks, then state updates, then external calls.",
      ],
    },
    {
      title: "Choosing and pinning a compiler version",
      explain: [
        "The compiler turns your source into the bytecode that actually runs, so a compiler bug becomes a contract bug. This has happened: certain older Vyper releases had a faulty reentrancy lock, and contracts built with them lost funds in 2023 even though their source code looked correct.",
        "Choose a recent release that has been out long enough to be widely used, and read its release notes and any security advisories.",
        "Then pin it. Write one exact version in the pragma rather than a range, so tests, audits and deployment all use the same compiler. Change the version on purpose and re-run every test when you do.",
      ],
      example: {
        lang: "Vyper",
        code: `# A range: any compatible 0.4 release may compile this file.
# pragma version ~=0.4.0

# Pinned: only this exact release may compile this file.
# pragma version 0.4.0`,
        caption: "A version range compared with an exact pinned version; a real file uses only one pragma.",
      },
      keyPoints: [
        "Compiler bugs can break contracts whose source is correct.",
        "Check release notes and advisories before choosing a version.",
        "Pin one exact version for testing, audit and deployment.",
      ],
    },
  ],
};
