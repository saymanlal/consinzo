import type { AcademyTheoryQuestion, PublicTheoryQuestion } from "./types";

const THEORY_BANK: readonly AcademyTheoryQuestion[] = [
  // =========================================================================
  // EASY QUESTIONS (1 - 20)
  // =========================================================================
  {
    id: "cs1-q01",
    number: 1,
    moduleId: "cs1-mod-1",
    difficulty: "easy",
    format: "mcq",
    prompt: "Which component of Ethereum executes compiled Solidity smart contract bytecode?",
    options: [
      "Ethereum Virtual Machine (EVM)",
      "MetaMask Browser Cache",
      "IPFS File Resolver",
      "SQL Query Engine"
    ],
    correctAnswer: "Ethereum Virtual Machine (EVM)",
    explanation:
      "Every Ethereum full node runs an isolated sandbox called the Ethereum Virtual Machine (EVM). When you deploy or call a contract, the EVM runs the compiled bytecode deterministically across the network.",
    realWorldExample:
      "When you swap tokens on Uniswap, every Ethereum validator runs the exact same EVM bytecode instructions to verify your new token balance.",
    whyOthersIncorrect:
      "MetaMask is a wallet that signs transactions, IPFS stores files off-chain, and Ethereum does not use an SQL query engine to run contracts."
  },
  {
    id: "cs1-q02",
    number: 2,
    moduleId: "cs1-mod-1",
    difficulty: "easy",
    format: "true-false",
    prompt: "Once a smart contract is deployed to Ethereum, its bytecode at that contract address cannot be silently rewritten by changing the original local .sol file.",
    options: ["True", "False"],
    correctAnswer: "True",
    explanation:
      "Blockchain bytecode is immutable once deployed at an address. Editing a file in Remix or VS Code only changes your local draft unless you deploy a brand new contract.",
    realWorldExample:
      "Because deployed contract code cannot be edited in place, developers test thoroughly on testnets and write modular upgrade patterns only when explicitly designed for.",
    whyOthersIncorrect:
      "False is incorrect because Ethereum nodes store verified cryptographic hashes of contract code at the address, preventing silent in-place source modification."
  },
  {
    id: "cs1-q03",
    number: 3,
    moduleId: "cs1-mod-1",
    difficulty: "easy",
    format: "fill-blank",
    prompt: "Fill in the blank: Every Solidity source file should declare its compiler version rule using the ______ solidity ^0.8.28; directive.",
    correctAnswer: "pragma",
    explanation:
      "`pragma solidity ^0.8.28;` tells the Solidity compiler (`solc`) which compiler versions are allowed to compile the source file so old/incompatible compilers are rejected.",
    realWorldExample:
      "Team repositories pin pragma rules like `pragma solidity ^0.8.28;` so CI pipelines and local Remix editors compile identically.",
    whyOthersIncorrect:
      "Keywords like `import`, `using`, or `version` do not declare the Solidity compiler version constraint; only `pragma` is valid syntax."
  },
  {
    id: "cs1-q04",
    number: 4,
    moduleId: "cs1-mod-1",
    difficulty: "easy",
    format: "mcq",
    prompt: "What is the main purpose of gas in an Ethereum transaction?",
    options: [
      "Metering computation and storage to pay validators and prevent infinite loops",
      "Encrypting private variables so nobody on-chain can inspect them",
      "Compressing Solidity comments into shorter strings",
      "Increasing the maximum size of a string variable"
    ],
    correctAnswer: "Metering computation and storage to pay validators and prevent infinite loops",
    explanation:
      "Every EVM opcode costs a fixed amount of gas. Because callers pay ETH (`gasUsed * gasPrice`), spam and infinite loops run out of gas and stop cleanly.",
    realWorldExample:
      "A simple ETH transfer costs 21,000 gas, whereas writing new student records into contract storage costs more gas because thousands of nodes store it.",
    whyOthersIncorrect:
      "Gas never encrypts contract data (all blockchain state is public), does not compress comments (comments are stripped at compile time), and does not resize strings."
  },
  {
    id: "cs1-q05",
    number: 5,
    moduleId: "cs1-mod-1",
    difficulty: "easy",
    format: "explain-concept",
    prompt: "Which statement accurately describes the difference between Web2 and Web3 applications?",
    options: [
      "Web2 stores state on company-controlled servers; Web3 puts core ownership rules and state on decentralized ledgers",
      "Web2 cannot use JavaScript in browsers, whereas Web3 removes all frontend code",
      "Web3 contracts run without needing any digital signatures",
      "Web2 databases are always slower than Layer-1 blockchains for private analytics"
    ],
    correctAnswer: "Web2 stores state on company-controlled servers; Web3 puts core ownership rules and state on decentralized ledgers",
    explanation:
      "In Web2, a company database holds your balance and can freeze or alter it unilaterally. In Web3, smart contracts enforce transparent rules verified by the network.",
    realWorldExample:
      "An airline loyalty point sits in the airline's Web2 SQL database, while an ERC-20 token balance sits in a public contract controlled only by your wallet key.",
    whyOthersIncorrect:
      "Web3 still uses normal Web/JS frontends, always requires wallet signatures for state changes, and blockchains are designed for trust minimization rather than private analytics speed."
  },
  {
    id: "cs1-q06",
    number: 6,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "mcq",
    prompt: "What is the default value of an uninitialized `uint256` state variable in Solidity?",
    options: ["0", "null", "undefined", "-1"],
    correctAnswer: "0",
    explanation:
      "Solidity has no `null` or `undefined`. Every type initializes to its deterministic zero-equivalent value, so `uint256` starts at `0`, `bool` at `false`, and `address` at `address(0)`.",
    realWorldExample:
      "When you create `mapping(address => uint256) public balances;`, every wallet on Earth automatically starts with a balance of `0` without writing a loop.",
    whyOthersIncorrect:
      "`null` and `undefined` come from Java/JavaScript and do not exist in Solidity; `-1` is impossible in an unsigned `uint256`."
  },
  {
    id: "cs1-q07",
    number: 7,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "true-false",
    prompt: "A variable declared with the `uint256` type in Solidity can hold negative numbers such as `-42`.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "`uint` stands for unsigned integer (0 and positive whole numbers only). To store negative numbers, Solidity provides signed integers like `int256`.",
    realWorldExample:
      "Token supplies and ages use `uint256`, while temperature deltas or profit-and-loss differences use `int256`.",
    whyOthersIncorrect:
      "True is incorrect because assigning a negative literal to `uint256` causes a compile-time type error."
  },
  {
    id: "cs1-q08",
    number: 8,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "predict-output",
    prompt: "What value does `compute()` return?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MathDemo {
    function compute() public pure returns (uint256) {
        uint256 a = 7;
        uint256 b = 2;
        return a / b;
    }
}`,
    options: ["3", "3.5", "4", "0"],
    correctAnswer: "3",
    explanation:
      "Solidity does not have floating-point decimals. Integer division truncates any remainder toward zero, so `7 / 2` evaluates to `3`.",
    realWorldExample:
      "Fee calculations multiply by basis points first (e.g., `(amount * 250) / 10_000` for 2.5%) before dividing so integer truncation doesn't wipe out the fee.",
    whyOthersIncorrect:
      "`3.5` requires floats (unsupported in Solidity), `4` would be rounding up instead of truncating, and `0` would only happen if `a < b`."
  },
  {
    id: "cs1-q09",
    number: 9,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "fill-blank",
    prompt: "Fill in the blank: The Solidity global expression that returns the wallet or contract address currently calling the function is msg.______.",
    correctAnswer: "sender",
    explanation:
      "`msg.sender` identifies the immediate caller of the current function call, verified by cryptographic transaction signature or parent contract execution.",
    realWorldExample:
      "When Alice calls `deposit()`, `msg.sender` equals Alice's `0x...` address so the bank credits Alice's balance instead of someone else's.",
    whyOthersIncorrect:
      "`msg.value` is the ETH sent in wei, `msg.data` is raw calldata bytes, and `msg.caller` is not a valid Solidity keyword."
  },
  {
    id: "cs1-q10",
    number: 10,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "mcq",
    prompt: "Where is a state variable permanently stored between blockchain transactions?",
    options: [
      "Contract Storage on-chain",
      "Temporary CPU Memory cleared after the call",
      "The caller's local browser sessionStorage",
      "The ABI JSON manifest"
    ],
    correctAnswer: "Contract Storage on-chain",
    explanation:
      "Variables declared directly inside the `contract { ... }` body outside any function live in persistent contract `storage` across all future blocks.",
    realWorldExample:
      "The `totalSupply` and `balances` mapping of USDC sit in contract storage so balances persist indefinitely.",
    whyOthersIncorrect:
      "`memory` variables are temporary and erased when a function finishes; browsers and ABI JSON files do not hold live blockchain state."
  },
  {
    id: "cs1-q11",
    number: 11,
    moduleId: "cs1-mod-2",
    difficulty: "easy",
    format: "find-error",
    prompt: "Why does the compiler reject `greet()` below?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Greeter {
    function greet() public pure returns (string) {
        return "Hello Solidity";
    }
}`,
    options: [
      "The return type `string` is missing its required data location `memory`",
      "`pure` functions cannot return strings in Solidity",
      "Double quotes are forbidden in Solidity strings",
      "`contract Greeter` must inherit from `BaseContract`"
    ],
    correctAnswer: "The return type `string` is missing its required data location `memory`",
    explanation:
      "Reference types (`string`, `bytes`, arrays, structs) in function parameters or return types must specify a data location (`memory` or `calldata`). Here it must be `returns (string memory)`.",
    realWorldExample:
      "Every beginner hits this compiler error when returning their first `string` getter—adding `memory` fixes it immediately.",
    whyOthersIncorrect:
      "`pure` functions can return strings, double quotes are completely valid for string literals, and contracts do not require inheriting from any base class."
  },
  {
    id: "cs1-q12",
    number: 12,
    moduleId: "cs1-mod-3",
    difficulty: "easy",
    format: "mcq",
    prompt: "Which function mutability modifier promises the function reads neither storage state nor block globals, computing purely from its arguments?",
    options: ["pure", "view", "payable", "virtual"],
    correctAnswer: "pure",
    explanation:
      "`pure` means no reading and no modifying blockchain state. A `pure` function like `add(uint256 a, uint256 b)` only operates on its inputs and local variables.",
    realWorldExample:
      "Math helper functions like calculating a percentage or checking if `n % 2 == 0` are marked `pure`.",
    whyOthersIncorrect:
      "`view` allows reading state variables, `payable` allows receiving ETH, and `virtual` allows child contracts to override a function."
  },
  {
    id: "cs1-q13",
    number: 13,
    moduleId: "cs1-mod-3",
    difficulty: "easy",
    format: "true-false",
    prompt: "A `constructor` runs automatically once at deployment time and can then be called repeatedly by any user later.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "A `constructor` executes strictly once during contract deployment and is not part of the deployed runtime bytecode—nobody can ever call it again.",
    realWorldExample:
      "Setting `owner = msg.sender;` inside `constructor()` ensures only the deployer becomes owner once, forever preventing hijackers from re-running it.",
    whyOthersIncorrect:
      "True is false because Solidity intentionally discards constructor execution code after deployment."
  },
  {
    id: "cs1-q14",
    number: 14,
    moduleId: "cs1-mod-3",
    difficulty: "easy",
    format: "mcq",
    prompt: "What happens if the condition inside `require(amount > 0, \"Invalid amount\");` evaluates to `false`?",
    options: [
      "The transaction reverts, state changes roll back, and remaining gas is refunded",
      "The function skips that single line and keeps running",
      "The contract deletes itself from Ethereum",
      "`amount` is automatically clamped to `1`"
    ],
    correctAnswer: "The transaction reverts, state changes roll back, and remaining gas is refunded",
    explanation:
      "`require` enforces preconditions. On failure it aborts execution cleanly, undoes any storage edits made earlier in the call, and refunds unused gas to the caller.",
    realWorldExample:
      "An exchange rejects a trade with `require(balance >= cost, \"Insufficient funds\")` so partial invalid updates never get saved.",
    whyOthersIncorrect:
      "Execution never continues past a failing `require`, contracts do not self-destruct on `require`, and values are never auto-adjusted."
  },
  {
    id: "cs1-q15",
    number: 15,
    moduleId: "cs1-mod-3",
    difficulty: "easy",
    format: "fill-blank",
    prompt: "Fill in the blank: To record an immutable log entry on the transaction receipt from an already declared event `Deposited`, you write ______ Deposited(msg.sender, msg.value);",
    correctAnswer: "emit",
    explanation:
      "Solidity requires the `emit` keyword before triggering an event so readers can immediately distinguish log emission from normal function calls.",
    realWorldExample:
      "Wallets and block explorers watch `emit Transfer(from, to, value);` to display your live token history.",
    whyOthersIncorrect:
      "`log`, `send`, and `dispatch` are not valid Solidity event keywords."
  },
  {
    id: "cs1-q16",
    number: 16,
    moduleId: "cs1-mod-3",
    difficulty: "easy",
    format: "mcq",
    prompt: "Which visibility level prevents other contracts and external EOAs from calling a function, restricting it solely to the declaring contract itself?",
    options: ["private", "public", "external", "internal"],
    correctAnswer: "private",
    explanation:
      "`private` functions can only be invoked inside the exact contract where they are defined—even derived child contracts cannot call them directly (unlike `internal`). Note: data marked `private` is still readable off-chain from raw storage.",
    realWorldExample:
      "A contract-specific validation helper used in only one contract can be marked `private` so neither external users nor subclasses call it out of context.",
    whyOthersIncorrect:
      "`public` allows everyone, `external` allows external callers, and `internal` allows both the declaring contract and inheriting child contracts."
  },
  {
    id: "cs1-q17",
    number: 17,
    moduleId: "cs1-mod-4",
    difficulty: "easy",
    format: "mcq",
    prompt: "In `mapping(address => uint256) public balances;`, what happens when you read `balances[someNewAddress]` before that address was ever written to?",
    options: [
      "It returns 0",
      "It reverts with KeyNotFound",
      "It returns false",
      "It throws an out-of-bounds panic"
    ],
    correctAnswer: "It returns 0",
    explanation:
      "Mappings in Solidity behave as if every possible key exists pre-initialized to the value type's default zero value (`0` for `uint256`).",
    realWorldExample:
      "Checking `balances[user]` for a brand-new user cleanly returns `0` instead of crashing your UI or requiring manual initialization for billions of addresses.",
    whyOthersIncorrect:
      "Mappings never revert on missing keys or throw bounds panics, and `balances` stores `uint256` rather than `bool`."
  },
  {
    id: "cs1-q18",
    number: 18,
    moduleId: "cs1-mod-4",
    difficulty: "easy",
    format: "true-false",
    prompt: "Fixed-size arrays like `uint256[5] scores;` support `.push()` to grow to length 6 at runtime.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "Fixed-size arrays (`uint256[5]`) have an immutable length baked into their type. Only dynamic storage arrays (`uint256[]`) support `.push()` and `.pop()`.",
    realWorldExample:
      "A 5-slot leaderboard uses `address[5]`, whereas an open student roster uses `address[]` so new students can enroll with `.push()`.",
    whyOthersIncorrect:
      "True is incorrect because attempting to call `.push()` on `uint256[5]` triggers a compile-time error."
  },
  {
    id: "cs1-q19",
    number: 19,
    moduleId: "cs1-mod-4",
    difficulty: "easy",
    format: "mcq",
    prompt: "When declaring `enum Status { Pending, Shipped, Delivered }`, what underlying integer represents `Status.Shipped`?",
    options: ["1", "0", "2", "10"],
    correctAnswer: "1",
    explanation:
      "Enums are zero-indexed integers under the hood: the first member (`Pending`) is `0`, the second (`Shipped`) is `1`, and `Delivered` is `2`.",
    realWorldExample:
      "Supply chain contracts store order states as readable enums while paying only 1 byte (`uint8`) in storage.",
    whyOthersIncorrect:
      "`0` is `Pending`, `2` is `Delivered`, and `10` is out of range for a 3-item enum."
  },
  {
    id: "cs1-q20",
    number: 20,
    moduleId: "cs1-mod-4",
    difficulty: "easy",
    format: "real-world-scenario",
    prompt: "You want to group each student's `id`, `name`, and `passed` flag together in one custom data record. Which Solidity construct should you use?",
    options: ["struct", "enum", "pragma", "modifier"],
    correctAnswer: "struct",
    explanation:
      "A `struct` bundles heterogeneous fields (`uint256 id; string name; bool passed;`) into one cohesive record type that can live inside arrays or mappings.",
    realWorldExample:
      "E-learning registries use `struct Student { string name; uint256 enrolledAt; bool graduated; }` mapped by student ID.",
    whyOthersIncorrect:
      "`enum` only stores one state choice from a fixed list, `pragma` sets compiler version, and `modifier` wraps function execution."
  },

  // =========================================================================
  // MEDIUM QUESTIONS (21 - 40)
  // =========================================================================
  {
    id: "cs1-q21",
    number: 21,
    moduleId: "cs1-mod-3",
    difficulty: "medium",
    format: "predict-output",
    prompt: "What does `getVal()` return after deploying `Counter` and calling `bump()` once?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Counter {
    uint256 private val = 10;

    modifier addBonus() {
        val += 1;
        _;
        val *= 2;
    }

    function bump() public addBonus {
        val += 4;
    }

    function getVal() public view returns (uint256) {
        return val;
    }
}`,
    options: ["30", "22", "15", "24"],
    correctAnswer: "30",
    explanation:
      "`addBonus` runs `val += 1` (10 -> 11) BEFORE `_;`, then runs the body of `bump()` (`val += 4`: 11 -> 15), and finally runs `val *= 2` AFTER `_;` (15 -> 30).",
    realWorldExample:
      "Reentrancy guards use code both before (`locked = true;`) and after (`locked = false;`) the `_;` placeholder.",
    whyOthersIncorrect:
      "`22` ignores `+ 4`; `15` skips the post-`_;` multiplication; `24` forgets the initial `+ 1` or computes in the wrong order."
  },
  {
    id: "cs1-q22",
    number: 22,
    moduleId: "cs1-mod-4",
    difficulty: "medium",
    format: "explain-concept",
    prompt: "Why is `calldata` generally cheaper in gas than `memory` for `external` function array or string parameters?",
    options: [
      "`calldata` reads directly from the transaction input buffer without copying bytes into expandable EVM memory",
      "`calldata` automatically bypasses transaction signature checks",
      "`calldata` stores parameters permanently in disk storage for free",
      "`calldata` strips all lowercase characters before execution"
    ],
    correctAnswer: "`calldata` reads directly from the transaction input buffer without copying bytes into expandable EVM memory",
    explanation:
      "`memory` parameters force the EVM to allocate and copy incoming transaction payload bytes into writable RAM. `calldata` is read-only and read in place with zero copy overhead.",
    realWorldExample:
      "High-volume minting or batch-airdrop contracts accept `address[] calldata recipients` to save callers substantial gas.",
    whyOthersIncorrect:
      "Signature verification is unaffected, `calldata` is non-persistent per call (not storage), and no characters are stripped."
  },
  {
    id: "cs1-q23",
    number: 23,
    moduleId: "cs1-mod-4",
    difficulty: "medium",
    format: "find-error",
    prompt: "Spot the bug in `updateFirstMarks`: calling it fails to actually save the updated `marks` on-chain!",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract GradeBook {
    struct Student { string name; uint256 marks; }
    mapping(uint256 => Student) public students;

    function updateMarks(uint256 id, uint256 newMarks) public {
        Student memory s = students[id];
        s.marks = newMarks;
    }
}`,
    options: [
      "`Student memory s` creates a temporary copy; changing it does not modify storage unless `Student storage s` is used",
      "`students[id]` cannot be read inside a `public` function",
      "Structs in Solidity cannot have their numeric fields reassigned after deployment",
      "`newMarks` must be marked `payable` to write to a struct"
    ],
    correctAnswer: "`Student memory s` creates a temporary copy; changing it does not modify storage unless `Student storage s` is used",
    explanation:
      "`Student memory s = students[id]` copies the struct out of storage into temporary memory. Updating `s.marks` edits only that temporary copy, which disappears when the function returns. Use `Student storage s = students[id];` instead.",
    realWorldExample:
      "A classic audit bug in staking contracts is mutating a `memory` user struct (`user.rewardDebt = ...`) and forgetting to write it back or use `storage`.",
    whyOthersIncorrect:
      "Public functions can freely read and edit mappings, struct fields are mutable in storage, and `payable` applies only to ETH-receiving functions/addresses."
  },
  {
    id: "cs1-q24",
    number: 24,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "mcq",
    prompt: "To override a function `foo()` defined in a parent contract, what keyword combination is required in Solidity 0.8+?",
    options: [
      "Parent marks `foo` as `virtual`; child marks `foo` as `override`",
      "Parent marks `foo` as `override`; child marks `foo` as `virtual`",
      "Both parent and child mark `foo` as `immutable`",
      "Neither contract needs keywords; Solidity overrides silently"
    ],
    correctAnswer: "Parent marks `foo` as `virtual`; child marks `foo` as `override`",
    explanation:
      "Solidity 0.8 requires explicit opt-in on both ends so developers cannot accidentally shadow parent behavior without noticing: `virtual` grants permission to override, `override` confirms intent.",
    realWorldExample:
      "OpenZeppelin `ERC20` marks `_update` as `virtual`, and custom tokens mark `_update(...) internal override` to add fee or pause rules.",
    whyOthersIncorrect:
      "The keywords are reversed in option 2, `immutable` is for state variables only, and silent overriding has been illegal since Solidity 0.6."
  },
  {
    id: "cs1-q25",
    number: 25,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "true-false",
    prompt: "A Solidity `interface` may define state variables and a `constructor`.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "Interfaces in Solidity only describe external function/event/error signatures—they cannot hold state variables, constructors, or implemented function bodies.",
    realWorldExample:
      "`IERC20` defines `transfer` and `balanceOf` signatures so your contract can talk to any ERC-20 token without storing state of its own.",
    whyOthersIncorrect:
      "True is false; if you need shared state variables or partially implemented helpers with unimplemented hooks, use an `abstract contract` instead."
  },
  {
    id: "cs1-q26",
    number: 26,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "fill-blank",
    prompt: "Fill in the blank: Since Solidity 0.8.4, reverting with a custom ______ saves significant gas compared to storing long `require` string messages in bytecode.",
    correctAnswer: "error",
    explanation:
      "Custom `error Unauthorized(address caller);` paired with `revert Unauthorized(msg.sender);` encodes only a 4-byte selector instead of storing ASCII revert strings in runtime bytecode.",
    realWorldExample:
      "Modern protocols like Uniswap v4 and OpenZeppelin v5 use `error ERC20InsufficientBalance(...)` throughout instead of string messages.",
    whyOthersIncorrect:
      "`event` logs non-reverting events; `assert` is for internal invariants; `exception` is not a Solidity keyword."
  },
  {
    id: "cs1-q27",
    number: 27,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "mcq",
    prompt: "Which special function runs when a contract receives plain ETH with EMPTY calldata (`msg.data.length == 0`)?",
    options: ["receive() external payable", "fallback() external", "constructor() payable", "deposit() internal"],
    correctAnswer: "receive() external payable",
    explanation:
      "When a wallet sends pure ETH to your contract address with empty calldata, the EVM routes to `receive() external payable` if defined (otherwise falling back to a `payable fallback()`).",
    realWorldExample:
      "A smart contract wallet exposes `receive() external payable {}` so users can top it up from MetaMask via a normal ETH send.",
    whyOthersIncorrect:
      "Non-payable `fallback()` reverts on ETH transfers, `constructor()` only runs once at deploy, and `internal` functions cannot receive external ETH directly."
  },
  {
    id: "cs1-q28",
    number: 28,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "mcq",
    prompt: "How does `internal` function linking inside a `library` differ from `using SafeMath for uint256` vs external library calls?",
    options: [
      "Libraries with only `internal` functions are embedded directly into the caller's bytecode; no separate library deployment is required",
      "Internal library functions automatically run on a second blockchain",
      "Libraries can hold persistent ETH balances in `address(library)`",
      "`internal` library functions ignore visibility and become `public` at compile time"
    ],
    correctAnswer: "Libraries with only `internal` functions are embedded directly into the caller's bytecode; no separate library deployment is required",
    explanation:
      "When all functions in a library are `internal`, `solc` inlines them directly into your compiled contract, keeping deployment simple and avoiding `DELEGATECALL` gas overhead.",
    realWorldExample:
      "OpenZeppelin's `Strings` and `Math` libraries consist of `internal pure` helpers compiled straight into contracts that import them.",
    whyOthersIncorrect:
      "Libraries run on the same EVM chain, cannot hold state or own ETH meaningfully on their own unless sent directly without storage, and `internal` stays internal."
  },
  {
    id: "cs1-q29",
    number: 29,
    moduleId: "cs1-mod-5",
    difficulty: "medium",
    format: "predict-output",
    prompt: "After running `callTarget()`, what is `x` inside `Caller` vs `Callee`?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Callee {
    uint256 public x = 1;
    function setX(uint256 _x) external { x = _x; }
}

contract Caller {
    uint256 public x = 99;
    function callTarget(address target) external {
        Callee(target).setX(42);
    }
}`,
    options: [
      "Caller.x stays 99; Callee.x becomes 42",
      "Caller.x becomes 42; Callee.x stays 1",
      "Both Caller.x and Callee.x become 42",
      "Both stay unchanged because interfaces must be used"
    ],
    correctAnswer: "Caller.x stays 99; Callee.x becomes 42",
    explanation:
      "A standard external contract call (`Callee(target).setX(42)`) executes inside `Callee`'s own context and storage, leaving `Caller.x` completely untouched.",
    realWorldExample:
      "When a Vault contract calls `token.transfer(user, amount)`, the token contract updates its own ledger while the Vault keeps its own accounting untouched.",
    whyOthersIncorrect:
      "`Caller`'s storage is only modified by `delegatecall`, not standard external `CALL`."
  },
  {
    id: "cs1-q30",
    number: 30,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "mcq",
    prompt: "Which security attack happens when an attacker's fallback/receive function recursively re-enters `withdraw()` before the victim updates the user's balance?",
    options: ["Reentrancy", "Front-running", "Arithmetic overflow", "Signature malleability"],
    correctAnswer: "Reentrancy",
    explanation:
      "If a contract sends ETH before setting `balances[msg.sender] = 0`, a malicious contract's `receive()` function can immediately call `withdraw()` again while its balance is still positive.",
    realWorldExample:
      "The 2016 DAO hack drained millions of dollars of ETH because funds were transferred before the internal ledger balance was decremented.",
    whyOthersIncorrect:
      "Front-running reorders pending mempool transactions, overflow wraps numbers (checked by Solidity 0.8+), and signature malleability relates to ECDSA `v,r,s` signatures."
  },
  {
    id: "cs1-q31",
    number: 31,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "explain-concept",
    prompt: "Why do modern Solidity guidelines prefer `(bool ok, ) = recipient.call{value: amount}(\"\"); require(ok);` over `recipient.transfer(amount);`?",
    options: [
      "`transfer` forwards a hardcoded 2,300 gas stipend that breaks multisigs and smart contract wallets whose `receive()` needs more gas",
      "`transfer` does not actually move ETH on mainnet",
      "`call` bypasses `require(ok)` automatically so failures are ignored",
      "`transfer` costs 10x more base gas on every EOA"
    ],
    correctAnswer: "`transfer` forwards a hardcoded 2,300 gas stipend that breaks multisigs and smart contract wallets whose `receive()` needs more gas",
    explanation:
      "`transfer()` and `send()` cap forwarded gas at 2,300—not enough for a Gnosis Safe, proxy wallet, or contract writing a storage log. Using `.call{value: amount}(\"\")` plus CEI/ReentrancyGuard handles all recipients safely.",
    realWorldExample:
      "Smart contract wallets (ERC-4337 / Safe) routinely fail to receive payouts from legacy contracts stuck using `.transfer()`.",
    whyOthersIncorrect:
      "`transfer` really moves ETH, `call` requires explicit `require(ok)` checking, and `transfer` is not 10x pricier on EOAs."
  },
  {
    id: "cs1-q32",
    number: 32,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "true-false",
    prompt: "Since Solidity 0.8.0, standard arithmetic (`+`, `-`, `*`) checks for integer overflow and underflow by default and reverts unless wrapped in `unchecked { ... }`.",
    options: ["True", "False"],
    correctAnswer: "True",
    explanation:
      "Starting with Solidity 0.8.0, checked arithmetic is built right into the compiler (`uint8(255) + 1` or `uint256(0) - 1` panics with code `0x11`), removing the old need for OpenZeppelin `SafeMath`.",
    realWorldExample:
      "Trying to subtract `1` from a zero `uint256` balance reverts automatically instead of wrapping to `2^256 - 1` tokens.",
    whyOthersIncorrect:
      "False only applied before Solidity 0.8.0 (0.7.x and older)."
  },
  {
    id: "cs1-q33",
    number: 33,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "find-error",
    prompt: "Identify the critical security bug in this `withdraw` function:",
    codeSnippet: `function withdraw() external {
    uint256 amount = balances[msg.sender];
    require(amount > 0, "Nothing to withdraw");

    (bool ok, ) = payable(msg.sender).call{value: amount}("");
    require(ok, "ETH transfer failed");

    balances[msg.sender] = 0;
}`,
    options: [
      "Effects (`balances[msg.sender] = 0`) happen AFTER the external call (Interaction), leaving it vulnerable to reentrancy",
      "`payable(msg.sender)` cannot receive ETH using `.call`",
      "`require(amount > 0)` should be checked after setting `balances` to `0`",
      "Returning nothing makes external functions revert automatically"
    ],
    correctAnswer: "Effects (`balances[msg.sender] = 0`) happen AFTER the external call (Interaction), leaving it vulnerable to reentrancy",
    explanation:
      "By the time `.call{value: amount}(\"\")` hands execution control to `msg.sender`, `balances[msg.sender]` is still untouched (`> 0`). Always zero the balance BEFORE the external call (Checks-Effects-Interactions).",
    realWorldExample:
      "Moving `balances[msg.sender] = 0;` right above `.call` plus adding `nonReentrant` eliminates this exploit.",
    whyOthersIncorrect:
      "`payable(msg.sender).call` is the standard way to send ETH, validating `amount > 0` after zeroing would always fail, and void external functions are completely normal."
  },
  {
    id: "cs1-q34",
    number: 34,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "real-world-scenario",
    prompt: "You want an admin-only pause switch in your contract. Why should you prefer `msg.sender == owner` over `tx.origin == owner`?",
    options: [
      "`tx.origin` tracks the original EOA, letting a malicious phishing contract trick the owner into calling it and hijack `owner` privileges",
      "`tx.origin` always returns `address(0)` on Ethereum mainnet",
      "`msg.sender` hides the user's transaction from block explorers",
      "`tx.origin` consumes 50,000 extra gas per comparison"
    ],
    correctAnswer: "`tx.origin` tracks the original EOA, letting a malicious phishing contract trick the owner into calling it and hijack `owner` privileges",
    explanation:
      "If the owner interacts with a malicious NFT/airdrop contract, that malicious contract can forward a call into your contract: `tx.origin` is STILL the owner's EOA, bypassing your auth check! `msg.sender` would safely identify the malicious intermediary contract.",
    realWorldExample:
      "Using `tx.origin` for authorization also breaks compatibility with smart contract wallets like Gnosis Safe because `tx.origin` is the relayer/signer EOA, not the Safe address.",
    whyOthersIncorrect:
      "`tx.origin` works on mainnet (not zero), `msg.sender` does not hide transactions, and both read cheaply in EVM."
  },
  {
    id: "cs1-q35",
    number: 35,
    moduleId: "cs1-mod-6",
    difficulty: "medium",
    format: "mcq",
    prompt: "Which security risk arises when someone ignores the boolean return value of `lowLevelAddress.call(...)` or `token.transfer(...)`?",
    options: [
      "Unchecked external call: the call can silently fail while the contract wrongly assumes success",
      "The compiler refuses to build because return booleans are mandatory syntax errors",
      "All events emitted earlier get deleted while storage changes stay",
      "The private key of the deployer is logged in calldata"
    ],
    correctAnswer: "Unchecked external call: the call can silently fail while the contract wrongly assumes success",
    explanation:
      "Low-level `.call` / `.send` does NOT revert when the target reverts—it returns `false`! If your code ignores `(bool ok, )`, it continues executing as if money transferred cleanly.",
    realWorldExample:
      "Always write `require(ok, \"Call failed\");` or OpenZeppelin `SafeERC20.safeTransfer(...)` when checking return statuses.",
    whyOthersIncorrect:
      "Solidity permits ignoring return values (it only warns at most, doesn't block compilation), failed events don't disappear selectively, and private keys are never transmitted in transactions."
  },
  {
    id: "cs1-q36",
    number: 36,
    moduleId: "cs1-mod-7",
    difficulty: "medium",
    format: "mcq",
    prompt: "In Remix / Web3 apps, what does the compiled **ABI (Application Binary Interface)** JSON describe?",
    options: [
      "The contract's public/external functions, events, errors, and parameter/return types so frontends and callers know how to encode/decode calls",
      "The private mnemonic seed phrase of the contract deployer",
      "Only the HTML styling colors used on Etherscan",
      "The raw validator list of Ethereum proof-of-stake"
    ],
    correctAnswer: "The contract's public/external functions, events, errors, and parameter/return types so frontends and callers know how to encode/decode calls",
    explanation:
      "EVM bytecode itself has no human function names—only 4-byte selectors and binary slots. The ABI tells MetaMask, ethers.js, and viem how to call `vote(uint256)` and parse its response.",
    realWorldExample:
      "Consinzo's frontend and SolveDeck's test runner use the compiled ABI to invoke contract methods cleanly.",
    whyOthersIncorrect:
      "The ABI contains zero secrets or seed phrases, no HTML CSS styling, and no validator node lists."
  },
  {
    id: "cs1-q37",
    number: 37,
    moduleId: "cs1-mod-7",
    difficulty: "medium",
    format: "true-false",
    prompt: "Calling a `public view` function externally (off-chain via `eth_call`) from your dApp frontend requires spending real ETH gas.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "Reading state directly from an RPC node via `view` / `pure` off-chain calls executes locally on one node without broadcasting a transaction to mempool or paying ETH gas.",
    realWorldExample:
      "Displaying `balanceOf(user)` or `totalVotes()` in a dApp dashboard costs the user zero ETH.",
    whyOthersIncorrect:
      "True only applies if another *state-changing transaction* calls that `view` function internally on-chain, where it shares the outer transaction's gas."
  },
  {
    id: "cs1-q38",
    number: 38,
    moduleId: "cs1-mod-7",
    difficulty: "medium",
    format: "mcq",
    prompt: "Why do developers deploy first to a local VM or public testnet (like Sepolia) before Ethereum Mainnet?",
    options: [
      "Testnets let you verify constructor args, gas usage, MetaMask flows, and edge cases with free test ETH before deploying immutable code with real value",
      "Solidity files compiled on Mainnet cannot define arrays",
      "Mainnet automatically converts uint256 into strings",
      "MetaMask blocks all mainnet deployments until a GitHub repo gets 1,000 stars"
    ],
    correctAnswer: "Testnets let you verify constructor args, gas usage, MetaMask flows, and edge cases with free test ETH before deploying immutable code with real value",
    explanation:
      "Bugs on Mainnet cost real funds and cannot be quietly patched in place. Local VMs give instant feedback and testnets mirror real gas, wallets, and explorers safely.",
    realWorldExample:
      "Every production team deploys candidate contracts to Sepolia and verifies them on Etherscan before touching Mainnet.",
    whyOthersIncorrect:
      "Mainnet and testnets run identical EVM rules for arrays and types, and MetaMask imposes no GitHub star gate."
  },
  {
    id: "cs1-q39",
    number: 39,
    moduleId: "cs1-mod-7",
    difficulty: "medium",
    format: "fill-blank",
    prompt: "Fill in the blank: 1 Ether equals 10^18 ______ (the smallest indivisible unit of ETH used in Solidity `msg.value`).",
    correctAnswer: "wei",
    explanation:
      "The EVM represents all Ether amounts internally as integer counts of `wei` (`1 ether == 1e18 wei`), avoiding floating-point precision errors.",
    realWorldExample:
      "`require(msg.value >= 0.01 ether)` compiles down to checking `msg.value >= 10000000000000000` wei.",
    whyOthersIncorrect:
      "`gwei` is `10^9` wei (typically used for gas prices), `satoshi` is Bitcoin's unit, and `finney` is `10^15` wei."
  },
  {
    id: "cs1-q40",
    number: 40,
    moduleId: "cs1-mod-8",
    difficulty: "medium",
    format: "real-world-scenario",
    prompt: "In a Crowdfunding contract where donors can claim a refund if the funding `goal` is NOT met before `deadline`, which check order is mandatory inside `refund()`?",
    options: [
      "Verify `block.timestamp >= deadline && totalRaised < goal && contributions[msg.sender] > 0`, zero `contributions[msg.sender] = 0`, then send ETH",
      "Send ETH first, then check `block.timestamp >= deadline`",
      "Allow refunds before `deadline` so any user can drain the campaign anytime",
      "Divide `address(this).balance` equally among all Ethereum addresses"
    ],
    correctAnswer: "Verify `block.timestamp >= deadline && totalRaised < goal && contributions[msg.sender] > 0`, zero `contributions[msg.sender] = 0`, then send ETH",
    explanation:
      "Enforcing both deadline expiry and failed goal guarantees refunds only open after a failed campaign, and zeroing `contributions[msg.sender]` before sending ETH prevents double-refund reentrancy.",
    realWorldExample:
      "Every trustless Kickstarter-style Web3 escrow separates `claimFunds()` (goal reached) from `refund()` (deadline passed without reaching goal).",
    whyOthersIncorrect:
      "Sending ETH first allows reentrancy; allowing early refunds breaks campaign guarantees; splitting equally steals contributors' deposits."
  },

  // =========================================================================
  // HARD QUESTIONS (41 - 50)
  // =========================================================================
  {
    id: "cs1-q41",
    number: 41,
    moduleId: "cs1-mod-6",
    difficulty: "hard",
    format: "real-world-scenario",
    prompt: "A raffle contract stores all participants in `address[] players` and pays every player in a single `distributePrizes()` `for` loop using `.call{value: share}(\"\")`. Why can one malicious contract break payouts for everyone?",
    options: [
      "Denial of Service (DoS): if one recipient's `receive()` always reverts OR there are too many players to fit inside the block gas limit, the whole `distributePrizes()` transaction reverts",
      "Solidity forbids `for` loops over address arrays when ETH is held by the contract",
      "`address[]` automatically sorts alphabetically and deletes duplicates on `.push()`",
      "The EVM stops supporting `.call` inside loops after iteration #2"
    ],
    correctAnswer: "Denial of Service (DoS): if one recipient's `receive()` always reverts OR there are too many players to fit inside the block gas limit, the whole `distributePrizes()` transaction reverts",
    explanation:
      "Push-payment loops couple every user's payout together. If a single smart contract entry reverts on receiving ETH—or the array grows beyond the 30M block gas limit—nobody can ever get paid. The solution is **Pull-over-Push** (`claimReward()`).",
    realWorldExample:
      "The famous 'King of the Ether' bug happened when a smart-contract king rejected pushed ETH, permanently freezing the game.",
    whyOthersIncorrect:
      "Loops over addresses and repeated `.call` invocations are syntactically legal in Solidity; arrays neither auto-sort nor dedupe."
  },
  {
    id: "cs1-q42",
    number: 42,
    moduleId: "cs1-mod-6",
    difficulty: "hard",
    format: "explain-concept",
    prompt: "What happens if an attacker observes your unconfirmed public swap or bounty-answer submission in the mempool and submits the exact same solution with a higher gas priority fee?",
    options: [
      "Front-running (MEV): validators include the higher-fee transaction first, letting the attacker claim the reward or profit ahead of the original sender",
      "Reentrancy: the attacker calls the same block twice recursively",
      "Underflow: higher gas fees subtract from `msg.value` inside the function",
      "Compiler mismatch: the higher fee changes the contract pragma version"
    ],
    correctAnswer: "Front-running (MEV): validators include the higher-fee transaction first, letting the attacker claim the reward or profit ahead of the original sender",
    explanation:
      "Because unconfirmed transactions sit publicly in the mempool, generalized bots inspect inputs (`submitAnswer(\"secret\")`), copy them with higher priority fee, and get mined first. Defenses include commit-reveal hashes (`keccak256(abi.encodePacked(answer, salt, msg.sender))`).",
    realWorldExample:
      "On-chain puzzle bounties or ENS name registrations use a 2-step commit-reveal flow so bots cannot steal your answer or domain name in transit.",
    whyOthersIncorrect:
      "Reentrancy occurs inside execution callbacks, gas fees come from the caller's wallet rather than `msg.value`, and deployed pragma never changes."
  },
  {
    id: "cs1-q43",
    number: 43,
    moduleId: "cs1-mod-2",
    difficulty: "hard",
    format: "predict-output",
    prompt: "What does `checkPacked()` vs `storage` packing imply for this struct's EVM 32-byte storage slots?",
    codeSnippet: `struct AccountMeta {
    uint128 balanceA;
    uint128 balanceB;
    address owner;
}`,
    options: [
      "`balanceA` and `balanceB` pack tightly into Slot 0 (16 + 16 = 32 bytes), and `owner` takes Slot 1 (20 bytes) — 2 slots total",
      "Each field always consumes a separate 32-byte slot — 3 slots total",
      "All three fields fit inside Slot 0 because `address` is 1 byte",
      "Solidity forbids placing `uint128` before `address` in a struct"
    ],
    correctAnswer: "`balanceA` and `balanceB` pack tightly into Slot 0 (16 + 16 = 32 bytes), and `owner` takes Slot 1 (20 bytes) — 2 slots total",
    explanation:
      "EVM storage consists of 32-byte (256-bit) slots. Contiguous variables smaller than 32 bytes pack into the same slot while fitting: `uint128` (16B) + `uint128` (16B) = 32B (Slot 0), and `address` (20B) occupies Slot 1.",
    realWorldExample:
      "Reordering struct fields like `(uint128 a, address b, uint128 c)` into `(uint128 a, uint128 c, address b)` saves an entire `SSTORE` slot (~20,000 gas on initial write!).",
    whyOthersIncorrect:
      "Solidity only uses 3 slots if fields are badly ordered (`uint128, address, uint128`); `address` is 20 bytes (not 1), and any ordering is valid syntax."
  },
  {
    id: "cs1-q44",
    number: 44,
    moduleId: "cs1-mod-5",
    difficulty: "hard",
    format: "find-error",
    prompt: "Why does deploying and using `Vault` below let anyone mint unlimited receipt value via `unchecked` arithmetic OR rounding?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BonusCalc {
    function splitEvenly(uint256 total, uint256 users) external pure returns (uint256) {
        unchecked {
            return total / users;
        }
    }
}`,
    options: [
      "`unchecked` disables overflow checks ONLY—WAIT: in Solidity 0.8+, division by zero STILL panics even inside `unchecked`, whereas `a - b` underflow would wrap silently! Look closely: why is `unchecked` dangerous if someone adds `total - fee` inside it?",
      "Inside `unchecked`, `total / users` never runs and always returns 0",
      "`unchecked` converts division into floating-point math",
      "`pure` functions cannot use `unchecked` blocks"
    ],
    correctAnswer: "`unchecked` disables overflow checks ONLY—WAIT: in Solidity 0.8+, division by zero STILL panics even inside `unchecked`, whereas `a - b` underflow would wrap silently! Look closely: why is `unchecked` dangerous if someone adds `total - fee` inside it?",
    explanation:
      "A common misconception is thinking `unchecked` turns off every check or is harmless for all math: `unchecked` disables overflow/underflow checks (so `total - fee` when `fee > total` silently wraps around to ~2^256!), though division by zero (`0x12`) still reverts even inside `unchecked`. Only wrap loop counters or provably bounded arithmetic in `unchecked`.",
    realWorldExample:
      "Auditors flag unnecessary `unchecked { amount - fee }` blocks immediately because any `fee > amount` edge case wraps the remaining amount to near infinity.",
    whyOthersIncorrect:
      "Division still executes inside `unchecked`, Solidity never gains floating-point math, and `pure` functions can use `unchecked` (e.g., `++i`)."
  },
  {
    id: "cs1-q45",
    number: 45,
    moduleId: "cs1-mod-8",
    difficulty: "hard",
    format: "mcq",
    prompt: "In an ERC-20 token, why must `transferFrom(from, to, amount)` check AND decrement `allowance[from][msg.sender]` BEFORE emitting `Transfer` or finishing?",
    options: [
      "So a delegated spender (`msg.sender`) cannot exceed the owner's approved spending cap or reuse stale allowance repeatedly",
      "Because `allowance` measures gas price instead of token quota",
      "Because `transferFrom` always sends ETH from the contract treasury",
      "Because `transfer` and `transferFrom` use identical `msg.sender == from` authorization"
    ],
    correctAnswer: "So a delegated spender (`msg.sender`) cannot exceed the owner's approved spending cap or reuse stale allowance repeatedly",
    explanation:
      "When Alice approves a DEX router (`approve(router, 100)`), the router calls `transferFrom(alice, pool, 100)`. Checking `allowance[alice][msg.sender] >= 100` and subtracting `100` prevents the router—or anyone else—from draining Alice beyond 100 tokens.",
    realWorldExample:
      "DeFi DEX swaps and lending protocols rely on `approve` + `transferFrom` so your wallet interacts cleanly with smart contracts in two explicit steps.",
    whyOthersIncorrect:
      "`allowance` tracks token spending quota, `transferFrom` moves ERC-20 ledger balances (not ETH), and `transferFrom` checks `msg.sender` as the approved spender rather than requiring `msg.sender == from`."
  },
  {
    id: "cs1-q46",
    number: 46,
    moduleId: "cs1-mod-8",
    difficulty: "hard",
    format: "true-false",
    prompt: "Marking a state variable `private` (`uint256 private secretPin;`) guarantees nobody in the world can discover `secretPin`'s value on Ethereum.",
    options: ["True", "False"],
    correctAnswer: "False",
    explanation:
      "In Solidity, `private` only restricts other **contracts** from calling a getter for that variable. All blockchain storage slots are 100% public—anyone can call `eth_getStorageAt(contractAddress, slotIndex)` off-chain and read `secretPin` immediately.",
    realWorldExample:
      "Never store passwords, private API keys, or unhashed raffle secrets on-chain even in `private` variables; instead store a cryptographic hash (`keccak256`) and verify off-chain/commit-reveal.",
    whyOthersIncorrect:
      "True is a dangerous misconception that has caused real on-chain game and lottery exploits."
  },
  {
    id: "cs1-q47",
    number: 47,
    moduleId: "cs1-mod-8",
    difficulty: "hard",
    format: "real-world-scenario",
    prompt: "In a Certificate Verification contract, an institution wants to issue diplomas without forcing 5,000 students onto a large array loop when verifying one hash. What data structure gives O(1) instant verification?",
    options: [
      "`mapping(bytes32 => Certificate)` keyed by deterministic certificate ID or document hash",
      "A linear search over `Certificate[] public allCerts` inside a `view` loop",
      "Storing all 5,000 PDFs concatenated into one single `string` variable",
      "Deploying 5,000 separate smart contracts manually without a registry"
    ],
    correctAnswer: "`mapping(bytes32 => Certificate)` keyed by deterministic certificate ID or document hash",
    explanation:
      "`mapping(bytes32 => Certificate)` computes a single `keccak256` storage slot lookup in O(1) constant gas regardless of whether there are 10 or 10 million certificates.",
    realWorldExample:
      "Credential and supply-chain registries hash student metadata + issue ID into a `bytes32` key and check `certificates[certHash].valid` instantaneously.",
    whyOthersIncorrect:
      "Linear loops scale poorly and can hit RPC/block gas limits; concatenating PDFs on-chain would cost millions of dollars in storage gas; deploying 5,000 contracts fragments indexing."
  },
  {
    id: "cs1-q48",
    number: 48,
    moduleId: "cs1-mod-3",
    difficulty: "hard",
    format: "predict-output",
    prompt: "Assuming Alice deploys `Vault` and Bob sends a tx calling `trigger()` WITHOUT sending ETH, what address and balance changes occur if `Vault` starts with 0 ETH?",
    codeSnippet: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Vault {
    address public lastCaller;
    uint256 public seenValue;

    function trigger() external payable {
        lastCaller = msg.sender;
        seenValue = msg.value;
    }
}`,
    options: [
      "`lastCaller` becomes Bob's address and `seenValue` becomes `0`",
      "Transaction reverts because `payable` functions REQUIRE `msg.value > 0`",
      "`lastCaller` becomes `address(this)` and `seenValue` becomes `1 wei`",
      "`lastCaller` stays `address(0)` because non-ETH calls skip state writes"
    ],
    correctAnswer: "`lastCaller` becomes Bob's address and `seenValue` becomes `0`",
    explanation:
      "`payable` *permits* receiving ETH—it does NOT *require* `msg.value > 0`. Sending `0` ETH to a `payable` function succeeds normally unless you explicitly add `require(msg.value > 0)`.",
    realWorldExample:
      "That's why deposit functions (`deposit() external payable`) must explicitly add `require(msg.value > 0, \"Zero deposit\");` instead of relying on `payable` alone!",
    whyOthersIncorrect:
      "`payable` never enforces non-zero value by itself, `msg.sender` is Bob (never `address(this)` on an EOA call), and state writes execute normally."
  },
  {
    id: "cs1-q49",
    number: 49,
    moduleId: "cs1-mod-8",
    difficulty: "hard",
    format: "find-error",
    prompt: "Find the authorization flaw in this Product Ownership Registry's `transferOwnership` function:",
    codeSnippet: `struct Product { address currentOwner; string name; bool registered; }
mapping(uint256 => Product) public products;

function transferProduct(uint256 productId, address newOwner) external {
    require(products[productId].registered, "Not registered");
    require(newOwner != address(0), "Zero address");
    products[productId].currentOwner = newOwner;
}`,
    options: [
      "Missing `require(products[productId].currentOwner == msg.sender, \"Not owner\")` — ANY user can steal ownership of any registered product!",
      "`newOwner != address(0)` blocks transferring to contracts",
      "Mappings cannot hold `Product` structs with `string` fields",
      "`external` functions cannot modify `public` mappings"
    ],
    correctAnswer: "Missing `require(products[productId].currentOwner == msg.sender, \"Not owner\")` — ANY user can steal ownership of any registered product!",
    explanation:
      "Checking that the product exists and `newOwner != address(0)` is good, but without verifying `msg.sender == products[productId].currentOwner`, an attacker can transfer your product to themselves in one call.",
    realWorldExample:
      "Broken access control is consistently one of the top Web3 vulnerability classes—always verify *who* `msg.sender` is authorized to act for.",
    whyOthersIncorrect:
      "Checking `!= address(0)` does not block contracts, structs with strings in mappings are valid, and `external` functions regularly update `public` mappings."
  },
  {
    id: "cs1-q50",
    number: 50,
    moduleId: "cs1-mod-8",
    difficulty: "hard",
    format: "fill-blank",
    prompt: "Fill in the blank: Following the secure ______-Effects-Interactions pattern prevents reentrancy by validating inputs first, mutating state variables second, and calling external contracts last.",
    correctAnswer: "Checks",
    explanation:
      "**Checks-Effects-Interactions (CEI)** is the golden rule of safe Solidity state transitions: 1) Check inputs & permissions (`require`), 2) Apply state changes (`balances[msg.sender] -= amount`), 3) Interact with external addresses/contracts last.",
    realWorldExample:
      "Vaults, crowdfunders, marketplaces, and staking rewards follow CEI in every withdraw and claim function.",
    whyOthersIncorrect:
      "`Calls`, `Contracts`, or `Compile` are not part of the Checks-Effects-Interactions pattern."
  }
];

export function getPublicTheoryQuestions(): PublicTheoryQuestion[] {
  return THEORY_BANK.map(({ correctAnswer: _a, explanation: _e, realWorldExample: _r, whyOthersIncorrect: _w, ...pub }) => pub);
}

export function getTheoryQuestionsCount(): number {
  return THEORY_BANK.length;
}

export function getTheoryQuestionStats(): {
  total: number;
  byDifficulty: Record<"easy" | "medium" | "hard", number>;
} {
  const byDifficulty = { easy: 0, medium: 0, hard: 0 };
  for (const q of THEORY_BANK) {
    byDifficulty[q.difficulty] += 1;
  }
  return { total: THEORY_BANK.length, byDifficulty };
}

export interface GradedTheoryResult {
  questionId: string;
  valid: true;
  correct: boolean;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
  realWorldExample: string;
  whyOthersIncorrect: string;
}

export function gradeTheoryAnswer(questionId: string, submittedAnswer: string): GradedTheoryResult | null {
  const q = THEORY_BANK.find((item) => item.id === questionId);
  if (!q) return null;

  const normalizedSubmitted = submittedAnswer.trim().toLowerCase();
  const normalizedExpected = q.correctAnswer.trim().toLowerCase();
  const correct = normalizedSubmitted.length > 0 && normalizedSubmitted === normalizedExpected;

  return {
    questionId: q.id,
    valid: true,
    correct,
    submittedAnswer: submittedAnswer.trim(),
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    realWorldExample: q.realWorldExample,
    whyOthersIncorrect: q.whyOthersIncorrect
  };
}
