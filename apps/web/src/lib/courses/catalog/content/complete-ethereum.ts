import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-ethereum-evm-mod-1": [
    {
      title: "What the EVM is",
      explain: [
        "The Ethereum Virtual Machine, or EVM, is the computer that runs smart contracts. It is not one machine. Every Ethereum node runs the same EVM rules on the same transactions, so they all reach the same result.",
        "Contracts are stored as bytecode, a list of small instructions called opcodes, such as add, store a value or call another contract. You write in a language like Solidity, and a compiler turns it into bytecode.",
        "Each opcode costs gas, a unit that measures work. Gas makes users pay for the computing they use and guarantees that every program stops.",
      ],
      keyPoints: [
        "The EVM runs the same way on every node, so results always match.",
        "Contracts are compiled to bytecode made of opcodes.",
        "Every opcode costs gas, which limits and prices computation.",
      ],
    },
    {
      title: "Wallet accounts and contract accounts",
      explain: [
        "Ethereum has two kinds of account. A wallet account, formally an externally owned account or EOA, is controlled by a private key. Whoever holds the key can sign transactions from it.",
        "A contract account is controlled by its code. It has no private key and cannot start a transaction. It runs only when a transaction or another contract calls it.",
        "Both kinds have a 20-byte address and can hold ETH. Every chain of activity begins with a wallet account signing a transaction, and contracts react from there.",
      ],
      example: {
        lang: "Solidity",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Inspector {
    // True if the address has contract code right now.
    function hasCode(address account) external view returns (bool) {
        return account.code.length > 0;
    }
}`,
        caption: "A contract can check whether an address currently has code, which is what separates contracts from plain wallets.",
      },
      keyPoints: [
        "A wallet account is controlled by a private key.",
        "A contract account is controlled by code and only acts when called.",
        "Only wallet accounts can start transactions.",
      ],
    },
    {
      title: "Nonce, balance, code and storage",
      explain: [
        "Every account has four pieces of state. The nonce is a counter. For a wallet it counts transactions sent, and each new transaction must use the next number, which stops an old transaction from being replayed.",
        "The balance is the ETH the account holds, measured in wei. One ETH is 10 to the power 18 wei.",
        "Code is the contract's bytecode and cannot be edited after deployment. Storage is the contract's permanent data, a table of 32-byte slots. For an ordinary wallet account, code and storage are empty.",
      ],
      example: {
        lang: "Bash",
        code: `# Read each part of an account with Foundry's cast tool.
# ADDR is an address and RPC is a node URL.
cast nonce   $ADDR --rpc-url $RPC
cast balance $ADDR --rpc-url $RPC
cast code    $ADDR --rpc-url $RPC
cast storage $ADDR 0 --rpc-url $RPC   # storage slot 0`,
        caption: "Four commands that read the nonce, balance, code and first storage slot of any account.",
      },
      keyPoints: [
        "The nonce orders transactions and prevents replays.",
        "Balance is counted in wei; 1 ETH is 10^18 wei.",
        "Code is fixed at deployment; storage is the data that changes.",
      ],
    },
    {
      title: "msg.sender and sending ETH",
      explain: [
        "Inside a contract function, msg.sender is the address that called it. It can be a user's wallet or another contract. It is the basis of ownership checks and per-user balances. msg.value is the amount of wei sent with the call.",
        "A function must be marked payable to receive ETH. Otherwise a call that carries ETH reverts.",
        "To send ETH out, the recommended way is a low-level call with a value. It returns a success flag that you must check. Sending ETH runs the receiver's code if it is a contract, so update your own state first.",
      ],
      example: {
        lang: "Solidity",
        code: `contract TipJar {
    address public owner = msg.sender;

    function tip() external payable {
        require(msg.value > 0, "no ETH sent");
    }

    function withdraw() external {
        require(msg.sender == owner, "not owner");
        (bool ok, ) = payable(owner).call{value: address(this).balance}("");
        require(ok, "transfer failed");
    }
}`,
        caption: "A payable function receives ETH, and the owner withdraws it with a checked call.",
      },
      keyPoints: [
        "msg.sender is the direct caller; msg.value is the ETH sent.",
        "Only payable functions can receive ETH.",
        "Send ETH with call and always check the success flag.",
      ],
    },
  ],
  "eco-ethereum-evm-mod-2": [
    {
      title: "Contract storage slots",
      explain: [
        "A contract's storage is a huge table of slots, each 32 bytes wide and numbered from zero. Solidity assigns state variables to slots in the order they are declared. Small variables that sit next to each other can share one slot, which is called packing.",
        "Mappings and dynamic arrays cannot fit in a fixed place. Their entries live at slots computed by hashing the key together with the variable's own slot number.",
        "Storage is the most expensive resource in the EVM. Writing a new slot costs far more than arithmetic, so good contracts store only what they need. Anyone can read any slot, even for private variables.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Layout {
    uint256 public total;        // slot 0
    address public owner;        // slot 1 (20 bytes)
    bool public paused;          // slot 1 too, packed next to owner
    mapping(address => uint256) public balances;   // slot 2

    // balances[user] is stored at keccak256(abi.encode(user, 2))
    function slotOf(address user) external pure returns (bytes32) {
        return keccak256(abi.encode(user, uint256(2)));
    }
}`,
        caption: "State variables fill slots in order, small ones pack together, and mapping entries live at hashed slots.",
      },
      keyPoints: [
        "Storage is a table of 32-byte slots filled in declaration order.",
        "Mapping entries are found by hashing the key with the slot number.",
        "Storage writes are costly, and private data is still readable by anyone.",
      ],
    },
    {
      title: "What a transaction contains",
      explain: [
        "A transaction is a signed message from a wallet account asking the network to do something. It is the only way state on Ethereum changes.",
        "Its main fields are the nonce, the to address, the value in wei, and the data. For a contract call, data holds the function selector, which is the first four bytes of the hash of the function signature, followed by the encoded arguments. To deploy a contract, to is left empty and data holds the contract's creation code.",
        "It also carries a gas limit, fee settings, the chain ID and the signature that proves the sender approved it.",
      ],
      example: {
        lang: "Text",
        code: `nonce:                 7
to:                    0x1111...1111   (token contract)
value:                 0
data:                  0xa9059cbb...   (transfer(address,uint256) + arguments)
gasLimit:              60000
maxFeePerGas:          30 gwei
maxPriorityFeePerGas:  1 gwei
chainId:               1
signature:             v, r, s`,
        caption: "The fields of a typical transaction that calls a token's transfer function.",
      },
      keyPoints: [
        "Only a signed transaction can change Ethereum's state.",
        "The data field selects the function and carries its arguments.",
        "The chain ID stops a transaction from being reused on another chain.",
      ],
    },
    {
      title: "Gas, the base fee and the priority fee",
      explain: [
        "Gas measures how much work a transaction does. A plain ETH transfer uses 21,000 gas, and contract calls use more. The gas limit is the most you allow the transaction to use.",
        "The price per unit of gas has two parts. The base fee is set by the protocol for each block. It rises when blocks are full and falls when they are not, and it is burned, meaning destroyed. The priority fee is a tip that goes to the validator who includes your transaction.",
        "You pay gas used times the sum of the two. Your max fee setting caps the price, and unused gas is refunded.",
      ],
      example: {
        lang: "Text",
        code: `gas used        = 50,000
base fee        = 20 gwei   (burned)
priority fee    =  2 gwei   (paid to the validator)

total fee = 50,000 x (20 + 2) gwei
          = 1,100,000 gwei
          = 0.0011 ETH`,
        caption: "A worked fee calculation: gas used multiplied by the base fee plus the priority fee.",
      },
      keyPoints: [
        "Fee equals gas used times base fee plus priority fee.",
        "The base fee is burned; the priority fee goes to the validator.",
        "The gas limit and max fee cap what you can be charged.",
      ],
    },
    {
      title: "Reverts: all or nothing",
      explain: [
        "A transaction is atomic. Either every step succeeds, or it reverts and every state change it made is undone, including changes in other contracts it called. Nothing is left half done.",
        "A revert happens when a require check fails, when code calls revert, when a checked calculation overflows, or when gas runs out. The sender still pays for the gas used up to that point.",
        "This lets you write checks anywhere and trust that a failure cleans up after itself. One exception needs care: a low-level call does not revert your code when the other contract fails. It returns false instead.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Bank {
    error InsufficientBalance(uint256 have, uint256 want);
    mapping(address => uint256) public balances;

    function transfer(address to, uint256 amount) external {
        uint256 have = balances[msg.sender];
        if (have < amount) revert InsufficientBalance(have, amount);
        balances[msg.sender] = have - amount;
        require(to != address(0), "zero address"); // failing here undoes the line above
        balances[to] += amount;
    }
}`,
        caption: "A custom error and a require check; if either fails, every earlier change in the transaction is undone.",
      },
      keyPoints: [
        "A reverted transaction leaves state exactly as it was.",
        "Gas spent before the revert is not refunded.",
        "A failed low-level call returns false and must be checked by hand.",
      ],
    },
  ],
  "eco-ethereum-evm-mod-3": [
    {
      title: "Compiling with solc",
      explain: [
        "solc is the Solidity compiler. It reads your source file and produces two things for each contract. The bytecode is what gets deployed and run by the EVM. The ABI, short for application binary interface, is a JSON description of the contract's functions and events that apps use to call it.",
        "The pragma line at the top of a source file says which compiler versions may build it. The compiler also has an optimizer that makes the bytecode cheaper to run.",
        "Tools such as Foundry and Hardhat call solc for you, but it helps to know that these two outputs are what everything else depends on.",
      ],
      example: {
        lang: "Bash",
        code: `# Write the bytecode (.bin) and the ABI (.abi) into the build folder
solc --optimize --bin --abi Counter.sol -o build

# The same step inside a Foundry project
forge build`,
        caption: "Compiling a contract directly with solc, and the equivalent Foundry command.",
      },
      keyPoints: [
        "The compiler outputs bytecode and an ABI.",
        "Bytecode runs on-chain; the ABI tells apps how to call it.",
        "The pragma fixes which compiler versions are allowed.",
      ],
    },
    {
      title: "Writing tests with forge",
      explain: [
        "Foundry is a toolkit for Ethereum development, and forge is its build and test tool. Tests are written in Solidity, the same language as the contract, so there is nothing else to learn.",
        "A test contract inherits from Test. The setUp function runs before each test and usually deploys a fresh contract. Every function whose name starts with test is run, and it fails if an assertion fails or the call reverts unexpectedly.",
        "The vm object provides cheatcodes, which are test-only helpers. vm.prank sets msg.sender for the next call, and vm.expectRevert says the next call must fail.",
      ],
      example: {
        lang: "Solidity",
        code: `import {Test} from "forge-std/Test.sol";
contract CounterTest is Test {
    Counter counter;
    function setUp() public { counter = new Counter(); }
    function test_Increment() public {
        counter.increment();
        assertEq(counter.number(), 1);
    }
    function test_RevertWhen_NotOwner() public {
        vm.prank(address(0xBEEF));   // next call comes from a stranger
        vm.expectRevert();           // and must revert
        counter.reset();
    }
}`,
        caption: "A forge test contract with one normal test and one that expects a revert from a non-owner.",
      },
      keyPoints: [
        "forge tests are Solidity contracts that inherit from Test.",
        "setUp runs before each test; functions starting with test are the tests.",
        "Cheatcodes such as vm.prank and vm.expectRevert control the test environment.",
      ],
    },
    {
      title: "Running a local chain with anvil",
      explain: [
        "anvil is the local Ethereum node that comes with Foundry. It runs a private chain on your computer, mines a block as soon as a transaction arrives, and starts with a set of test accounts that already hold ETH.",
        "It listens on a local address just like a real node, so wallets, scripts and front ends can connect to it. Nothing costs real money and you can restart from a clean state at any time.",
        "anvil can also fork a live network. It then behaves as a copy of that chain at a recent block, which lets you test against real deployed contracts.",
      ],
      example: {
        lang: "Bash",
        code: `# Terminal 1: start the local node (prints test accounts and keys)
anvil

# Terminal 2: talk to it. KEY is one of the printed private keys,
# ADDR is any address.
cast block-number --rpc-url http://127.0.0.1:8545
cast send $ADDR --value 1ether --private-key $KEY --rpc-url http://127.0.0.1:8545
cast balance $ADDR --rpc-url http://127.0.0.1:8545`,
        caption: "Starting anvil and then sending and reading ETH on the local chain with cast.",
      },
      keyPoints: [
        "anvil is a local node with pre-funded test accounts.",
        "It behaves like a real network but is free and resettable.",
        "Forking copies a live chain's state for realistic testing.",
      ],
    },
    {
      title: "Deploying with CREATE and CREATE2",
      explain: [
        "Deploying a contract means running its creation code so that the final bytecode is saved at a new address. The EVM has two opcodes for this, and they differ in how the address is chosen.",
        "CREATE derives the address from the deployer's address and the deployer's nonce. It is what a normal deployment transaction and the plain new keyword use. The address depends on how many deployments came before.",
        "CREATE2 derives the address from the deployer's address, a salt you choose and the hash of the creation code. Nothing depends on the nonce, so the address can be known in advance and can be the same on several chains.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Factory {
    function deploy() external returns (address) {
        return address(new Vault());                 // CREATE
    }
    function deployAt(bytes32 salt) external returns (address) {
        return address(new Vault{salt: salt}());     // CREATE2
    }
    function predict(bytes32 salt) external view returns (address) {
        bytes32 hash = keccak256(abi.encodePacked(
            bytes1(0xff), address(this), salt, keccak256(type(Vault).creationCode)
        ));
        return address(uint160(uint256(hash)));
    }
}`,
        caption: "A factory that deploys with both opcodes and predicts the CREATE2 address before deploying.",
      },
      keyPoints: [
        "CREATE addresses depend on the deployer and its nonce.",
        "CREATE2 addresses depend on the deployer, a salt and the creation code.",
        "CREATE2 lets you know an address before the contract exists.",
      ],
    },
  ],
  "eco-ethereum-evm-mod-4": [
    {
      title: "Reentrancy",
      explain: [
        "When your contract sends ETH to or calls another contract, that contract's code runs before your function has finished. It can call back into your contract. This is reentrancy.",
        "If your function has not yet updated its records, the second call sees the old values. A withdraw function that pays first and reduces the balance afterwards can be called again and again until the contract is empty.",
        "The fix is an order of work called checks, effects, interactions. Check the conditions, update your state, and only then call out. A reentrancy guard, a lock that makes a second entry revert, adds another layer.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => uint256) public balances;

function withdraw() external {
    uint256 amount = balances[msg.sender];      // check
    require(amount > 0, "nothing to withdraw");

    balances[msg.sender] = 0;                   // effect: update state first

    (bool ok, ) = msg.sender.call{value: amount}("");   // interaction last
    require(ok, "transfer failed");
}`,
        caption: "The balance is set to zero before ETH is sent, so a call back into withdraw finds nothing to take.",
      },
      keyPoints: [
        "An external call can run code that calls back into your contract.",
        "Update state before making external calls.",
        "Add a reentrancy guard to functions that move funds.",
      ],
    },
    {
      title: "Missing access control",
      explain: [
        "Every public or external function can be called by anyone on the internet. If a function mints tokens, withdraws funds, changes an owner or upgrades the contract, it needs a check on who is calling. Leaving that check out is one of the most common and most costly mistakes.",
        "The basic tool is comparing msg.sender with a stored owner. A modifier is a reusable piece of code that wraps a function, so the same check can be attached to many functions.",
        "Also protect setup functions. An initialize function that anyone can call lets the first caller become the owner.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Treasury {
    address public owner = msg.sender;

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    // Without onlyOwner, anyone could take the funds.
    function withdrawAll(address payable to) external onlyOwner {
        (bool ok, ) = to.call{value: address(this).balance}("");
        require(ok, "transfer failed");
    }
}`,
        caption: "An onlyOwner modifier restricts the withdrawal function to the stored owner.",
      },
      keyPoints: [
        "Public and external functions are open to everyone by default.",
        "Guard every function that moves value or changes settings.",
        "Check that setup and initialize functions cannot be called by strangers.",
      ],
    },
    {
      title: "Why tx.origin is unsafe for login checks",
      explain: [
        "tx.origin is the wallet account that signed the transaction. msg.sender is whoever called the current function. When a user calls your contract directly they are the same. When the user calls another contract and it calls yours, tx.origin is still the user but msg.sender is that other contract.",
        "A check written as tx.origin equals owner can therefore be passed by any contract the owner is tricked into calling. The attacker's contract simply forwards a call to yours while the owner's transaction is running.",
        "Use msg.sender for every permission check.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Wallet {
    address public owner = msg.sender;

    function sendBad(address payable to, uint256 amount) external {
        require(tx.origin == owner, "not owner");   // phishable
        to.transfer(amount);
    }

    function sendGood(address payable to, uint256 amount) external {
        require(msg.sender == owner, "not owner");  // only a direct call passes
        to.transfer(amount);
    }
}`,
        caption: "The first check can be passed by a malicious contract the owner calls; the second cannot.",
      },
      keyPoints: [
        "tx.origin is the original signer; msg.sender is the direct caller.",
        "A tx.origin check can be bypassed through a contract the owner interacts with.",
        "Always authorise with msg.sender.",
      ],
    },
    {
      title: "Unchecked external calls",
      explain: [
        "A normal Solidity call to another contract reverts if that contract fails. Low-level calls behave differently. call, delegatecall and send do not revert on failure. They return false and your code carries on.",
        "If you ignore that return value, your contract may record a payment as made when no ETH actually moved. The books and the real balances then disagree.",
        "The same trap exists with tokens. Some ERC-20 tokens return false on failure and some return nothing at all. A helper library such as OpenZeppelin's SafeERC20 handles both cases and reverts when a transfer did not succeed.",
      ],
      example: {
        lang: "Solidity",
        code: `function payBad(address payable to, uint256 amount) external {
    paid[to] += amount;
    to.send(amount);                 // result ignored: may fail silently
}

function payGood(address payable to, uint256 amount) external {
    paid[to] += amount;
    (bool ok, ) = to.call{value: amount}("");
    require(ok, "payment failed");   // failure reverts the whole call
}`,
        caption: "Ignoring the result of send hides failures, while checking the result of call reverts on them.",
      },
      keyPoints: [
        "Low-level calls return false on failure and do not revert.",
        "Always check the returned success flag.",
        "Use a safe transfer helper for ERC-20 tokens.",
      ],
    },
  ],
};
