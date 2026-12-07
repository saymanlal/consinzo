import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-tron-mod-1": [
    {
      title: "The TVM and how it relates to the EVM",
      explain: [
        "The TRON Virtual Machine, or TVM, is the program that runs smart contracts on TRON. It was built to be compatible with the EVM, Ethereum's virtual machine. You write contracts in Solidity and most Ethereum code compiles and runs with little or no change.",
        "The differences are around the edges. TRON measures execution in Energy instead of gas, uses its own address format, and uses a TRON build of the Solidity compiler that can lag behind the newest Ethereum version. Check these points whenever you port a contract.",
      ],
      example: {
        lang: "Solidity",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Greeter {
    string public greeting = "Hello, TRON";

    function setGreeting(string calldata g) external {
        greeting = g;
    }
}`,
        caption: "An ordinary Solidity contract that compiles for the TVM as written.",
      },
      keyPoints: [
        "The TVM runs Solidity contracts much like the EVM does.",
        "Fees, addresses and compiler versions are where TRON differs.",
      ],
    },
    {
      title: "Accounts and addresses that start with T",
      explain: [
        "A TRON account is controlled by a private key, like an Ethereum account. The address is shown in a format called Base58Check, which always starts with the letter T and includes a checksum that catches typing mistakes.",
        "The same address also has a hex form that starts with 41. Remove that 41 prefix and you have the 20-byte value Solidity uses for the address type. Libraries convert between the forms for you. A new account must be activated by receiving some TRX before it can send transactions.",
      ],
      example: {
        lang: "TypeScript",
        code: `// tronWeb is a connected TronWeb instance
const base58 = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

const hex = tronWeb.address.toHex(base58);
// "41a614f803b6fd780986a42c78ec9c7f77e6ded13c"

const back = tronWeb.address.fromHex(hex);
// "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"`,
        caption: "TronWeb converts between the T form and the hex form of the same address.",
      },
      keyPoints: [
        "TRON addresses start with T; the hex form starts with 41.",
        "Inside Solidity an address is still a 20-byte value.",
        "An account must receive TRX once before it becomes active.",
      ],
    },
    {
      title: "TRX and its smallest unit, SUN",
      explain: [
        "TRX is TRON's native coin. Its smallest unit is the SUN, and 1 TRX equals 1,000,000 SUN. Contracts and APIs work in SUN because whole numbers avoid rounding errors.",
        "This is six decimal places, where ETH has eighteen. Inside a contract, msg.value and address balances are in SUN. When you show an amount to a user, divide by one million. When you read an amount typed by a user, multiply by one million before sending it.",
      ],
      example: {
        lang: "TypeScript",
        code: `const sun = tronWeb.toSun(1.5);      // "1500000"
const trx = tronWeb.fromSun(2500000); // "2.5"

// Balances come back in SUN
const balance = await tronWeb.trx.getBalance(myAddress);
console.log(balance / 1_000_000, "TRX");`,
        caption: "TronWeb helpers convert between TRX and SUN.",
      },
      keyPoints: [
        "1 TRX = 1,000,000 SUN.",
        "Contracts always see amounts in SUN.",
      ],
    },
  ],
  "eco-tron-mod-2": [
    {
      title: "Storage slots on the TVM",
      explain: [
        "A contract on TRON keeps its state variables in 32-byte storage slots, laid out by the same rules as on Ethereum. Small variables declared next to each other can share one slot. Mappings and dynamic arrays place their items at slots derived by hashing.",
        "Storage is the costly part of execution. Writing a value to a slot that was empty uses far more Energy than changing an existing value or reading one. Fewer and smaller writes mean lower fees for your users.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Packed {
    // These three fit together in slot 0
    address public owner;   // 20 bytes
    uint64 public createdAt; // 8 bytes
    bool public paused;      // 1 byte

    // Slot 1
    uint256 public total;

    // Each balance lives at a slot derived from the key
    mapping(address => uint256) public balances;
}`,
        caption: "Variables that fit in 32 bytes together share a slot, which saves Energy.",
      },
      keyPoints: [
        "Storage layout on the TVM follows the EVM rules.",
        "Writing new slots is the most expensive operation.",
      ],
    },
    {
      title: "Bandwidth: paying for transaction size",
      explain: [
        "Bandwidth is the resource that pays for the bytes a transaction takes up on chain. Every transaction uses it, including a plain TRX transfer.",
        "Each active account receives a small free amount every day, enough for a few simple transfers. You can get more by staking TRX, which means locking it for a while. If you do not have enough Bandwidth, the network burns a little TRX from your balance instead. This is why casual users can often send TRX without paying a visible fee.",
      ],
      example: {
        lang: "TypeScript",
        code: `const res = await tronWeb.trx.getAccountResources(myAddress);

// Free daily Bandwidth and how much is used
console.log(res.freeNetLimit, res.freeNetUsed);

// Bandwidth obtained by staking TRX
console.log(res.NetLimit, res.NetUsed);`,
        caption: "Reading an account's Bandwidth allowance and usage with TronWeb.",
      },
      keyPoints: [
        "Bandwidth pays for transaction size in bytes.",
        "Accounts get some free each day; staking gives more; otherwise TRX is burned.",
      ],
    },
    {
      title: "Energy: paying for contract execution",
      explain: [
        "Energy pays for the computation and storage a smart contract uses. Plain transfers need none, but every contract call does, in addition to Bandwidth.",
        "There is no free daily Energy. You obtain it by staking TRX, or you let the network burn TRX to cover what you lack. Burning is simple but costs more over time for heavy users. A contract's deployer can also choose to pay part of the Energy for callers. Estimate the Energy of a call before sending it so you know the likely cost.",
      ],
      example: {
        lang: "TypeScript",
        code: `// Simulate a call without sending it, to see the Energy it would use
const result = await tronWeb.transactionBuilder.triggerConstantContract(
  tokenAddress,
  "transfer(address,uint256)",
  {},
  [
    { type: "address", value: recipient },
    { type: "uint256", value: 1_000_000 },
  ],
  myAddress,
);
console.log(result.energy_used);`,
        caption: "A simulated call reports how much Energy the real transaction would need.",
      },
      keyPoints: [
        "Energy pays for contract execution; Bandwidth pays for size.",
        "Get Energy by staking TRX or pay by burning TRX.",
      ],
    },
    {
      title: "TRC-20 tokens",
      explain: [
        "TRC-20 is TRON's standard for fungible tokens, which are tokens where every unit is interchangeable. It has the same functions and events as ERC-20 on Ethereum: transfer, approve, transferFrom, balanceOf and the rest.",
        "A TRC-20 token is a contract that records each holder's balance. Sending tokens means calling its transfer function, so it costs Energy, unlike sending TRX. Token contracts choose their own number of decimals, so read it from the contract instead of assuming a value.",
      ],
      example: {
        lang: "Solidity",
        code: `interface ITRC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address who) external view returns (uint256);
    function transfer(address to, uint256 value) external returns (bool);
    function approve(address spender, uint256 value) external returns (bool);
    function transferFrom(address from, address to, uint256 value)
        external returns (bool);
    function allowance(address owner, address spender)
        external view returns (uint256);
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
}`,
        caption: "The TRC-20 interface matches ERC-20 function for function.",
      },
      keyPoints: [
        "TRC-20 mirrors the ERC-20 interface.",
        "Token transfers are contract calls and need Energy.",
        "Read decimals from each token contract.",
      ],
    },
  ],
  "eco-tron-mod-3": [
    {
      title: "Setting up TronBox",
      explain: [
        "TronBox is a command-line tool for building TRON contracts. It is based on Truffle, an older Ethereum tool, so the layout will feel familiar: a folder for contracts, a folder for deployment scripts called migrations, and a folder for tests.",
        "Install it with npm, then create a project. The tronbox.js file in the project root holds your settings, such as compiler version and networks. Keep private keys in environment variables, not in that file.",
      ],
      example: {
        lang: "Bash",
        code: `npm install -g tronbox

mkdir my-tron-app && cd my-tron-app
tronbox init

# Creates:
#   contracts/    Solidity sources
#   migrations/   deployment scripts
#   test/         tests
#   tronbox.js    configuration`,
        caption: "Installing TronBox and creating an empty project.",
      },
      keyPoints: [
        "TronBox compiles, tests and deploys TRON contracts.",
        "Settings live in tronbox.js at the project root.",
      ],
    },
    {
      title: "Compiling Solidity for the TVM",
      explain: [
        "TRON maintains its own build of the Solidity compiler that targets the TVM. TronBox downloads the version you name in tronbox.js and uses it when you run the compile command.",
        "Pick a version that TRON supports and that matches the pragma line in your contracts. The newest Ethereum compiler release may not be available yet. Compiling writes one JSON file per contract into the build folder. Each file contains the ABI, which describes the contract's functions, and the bytecode that gets deployed.",
      ],
      example: {
        lang: "JavaScript",
        code: `// tronbox.js
module.exports = {
  compilers: {
    solc: {
      version: "0.8.20",
    },
  },
  networks: {
    // filled in the next lesson
  },
};

// Then run: tronbox compile`,
        caption: "The compiler version is set in tronbox.js and used by tronbox compile.",
      },
      keyPoints: [
        "TRON uses its own Solidity compiler build for the TVM.",
        "Choose a supported compiler version that matches your pragma.",
      ],
    },
    {
      title: "Deploying to the Nile testnet",
      explain: [
        "Nile is a public TRON test network. Test TRX is free from the Nile faucet, so mistakes cost nothing. Add Nile to the networks section of tronbox.js with the node address and the private key of a funded test account.",
        "A migration script tells TronBox which contracts to deploy and with which constructor arguments. Running the migrate command with the network name sends the deployment transactions and prints each contract's address in both T form and hex form.",
      ],
      example: {
        lang: "JavaScript",
        code: `// tronbox.js (networks section)
networks: {
  nile: {
    privateKey: process.env.PRIVATE_KEY_NILE,
    fullHost: "https://nile.trongrid.io",
    network_id: "3",
  },
},

// migrations/2_deploy.js
const Greeter = artifacts.require("Greeter");
module.exports = (deployer) => deployer.deploy(Greeter);

// Then run: tronbox migrate --network nile`,
        caption: "A Nile network entry, a migration script and the command that deploys.",
      },
      keyPoints: [
        "Nile is a free testnet; fund your account from its faucet.",
        "tronbox migrate --network nile runs your migration scripts there.",
      ],
    },
    {
      title: "Setting a fee limit",
      explain: [
        "The fee limit is the most TRX, written in SUN, that you allow a transaction to burn for Energy. It protects you from a call that turns out to be far more expensive than expected.",
        "If the call needs more than the limit allows, it fails with an out of energy error and the fee already used is not returned. Set the limit comfortably above your estimate, not exactly at it. You can set a default for a network in tronbox.js and override it for single calls in your scripts.",
      ],
      example: {
        lang: "TypeScript",
        code: `const token = await tronWeb.contract().at(tokenAddress);

// Allow this call to burn at most 50 TRX for Energy
await token.transfer(recipient, 1_000_000).send({
  feeLimit: 50_000_000, // in SUN
});`,
        caption: "A contract call with an explicit fee limit given in SUN.",
      },
      keyPoints: [
        "The fee limit caps the TRX a transaction may burn for Energy.",
        "Too low a limit makes the call fail while still costing you.",
      ],
    },
  ],
  "eco-tron-mod-4": [
    {
      title: "6 decimals versus 18 decimals",
      explain: [
        "ETH has 18 decimal places and TRX has 6. Code copied from Ethereum often contains amounts written for 18 decimals. The Solidity keyword ether still means ten to the power of eighteen, so on TRON a price of 1 ether is a million million TRX, not one.",
        "The same care applies to tokens. Many popular TRC-20 tokens use 6 decimals, while most Ethereum tokens use 18. Mixing them up makes amounts wrong by a huge factor. Write TRX amounts in SUN on purpose, and read a token's decimals before doing maths with it.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Shop {
    // Wrong on TRON: this is 10**18 SUN, far more TRX than exists
    // uint256 public constant PRICE = 1 ether;

    // Right: 1 TRX = 1,000,000 SUN
    uint256 public constant PRICE = 1_000_000;

    function buy() external payable {
        require(msg.value == PRICE, "send exactly 1 TRX");
    }
}`,
        caption: "A price meant to be 1 TRX must be written as one million SUN.",
      },
      keyPoints: [
        "Never use the ether unit for TRX amounts.",
        "Check token decimals; do not assume 18.",
      ],
    },
    {
      title: "Running out of Energy in loops",
      explain: [
        "Every step of a loop costs Energy. If a loop runs over a list that users can make longer, its cost grows without limit. Eventually one call needs more Energy than any fee limit allows, and the function fails every time.",
        "That can freeze funds if the loop is the only way to pay people out. An attacker can even add many tiny entries on purpose. Avoid loops over unbounded lists. Process a fixed number of items per call, or let each user act on their own entry.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Rewards {
    address[] public users;
    mapping(address => uint256) public owed;
    uint256 public next;

    function payBatch(uint256 count) external {
        uint256 end = next + count;
        if (end > users.length) end = users.length;
        for (uint256 i = next; i < end; i++) {
            owed[users[i]] += 1_000_000;
        }
        next = end;
    }
}`,
        caption: "Working through the list in fixed-size batches keeps each call affordable.",
      },
      keyPoints: [
        "Loops over growing lists eventually exceed any fee limit.",
        "Use batches or per-user actions instead.",
      ],
    },
    {
      title: "Checking token transfer results",
      explain: [
        "The TRC-20 transfer and transferFrom functions return a boolean that says whether the transfer worked. Some tokens return false on failure instead of reverting. If your contract ignores the result, it carries on as if it had been paid when no tokens moved.",
        "Always check the return value. Be aware that a few widely used tokens do not follow the standard exactly and may return nothing or an unexpected value. Test against the real token you plan to support, and use a safe transfer helper that handles these cases.",
      ],
      example: {
        lang: "Solidity",
        code: `interface ITRC20 {
    function transferFrom(address from, address to, uint256 value)
        external returns (bool);
}
contract Deposit {
    ITRC20 public token; // set at deployment
    mapping(address => uint256) public deposited;

    function deposit(uint256 amount) external {
        bool ok = token.transferFrom(msg.sender, address(this), amount);
        require(ok, "token transfer failed");
        deposited[msg.sender] += amount;
    }
}`,
        caption: "The deposit is recorded only after the token reports a successful transfer.",
      },
      keyPoints: [
        "A token transfer can fail without reverting.",
        "Require a true result, and test with the actual token contract.",
      ],
    },
    {
      title: "Pull payments instead of push payments",
      explain: [
        "A push payment is when your contract sends funds to users, often to several in one call. If one recipient is a contract that rejects the payment, the whole call fails and nobody gets paid. One bad address can block everyone.",
        "A pull payment turns this around. The contract only records what each user is owed, and each user calls a withdraw function to collect. A failure then affects only that user. Set the user's balance to zero before sending, so they cannot call back in and withdraw twice.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Payouts {
    mapping(address => uint256) public owed;
    function credit(address user) external payable {
        owed[user] += msg.value;
    }

    function withdraw() external {
        uint256 amount = owed[msg.sender];
        require(amount > 0, "nothing owed");
        owed[msg.sender] = 0; // update state before sending
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "payment failed");
    }
}`,
        caption: "Each user withdraws their own balance, so one failing recipient cannot block the rest.",
      },
      keyPoints: [
        "Record what is owed and let users withdraw it themselves.",
        "Zero the balance before sending to prevent a repeat withdrawal.",
      ],
    },
  ],
};
