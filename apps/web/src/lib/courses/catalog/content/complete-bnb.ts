import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-bnb-mod-1": [
    {
      title: "An EVM-compatible chain",
      explain: [
        "BNB Smart Chain, often shortened to BSC, is a separate blockchain that runs the Ethereum Virtual Machine, the same engine that executes contracts on Ethereum. A chain like this is called EVM-compatible.",
        "In practice your Solidity code, the compiled bytecode, and tools such as Foundry, Hardhat and MetaMask all work without changes. You only point them at a different network.",
        "It is still its own chain. It has its own validators, its own native coin called BNB, and its own state. A contract deployed on Ethereum does not exist on BSC until you deploy it there too.",
      ],
      example: {
        lang: "Bash",
        code: `# The same tool, two different chains: only the RPC URL changes.
cast chain-id --rpc-url https://ethereum-rpc.publicnode.com   # prints 1
cast chain-id --rpc-url https://bsc-dataseed.bnbchain.org     # prints 56`,
        caption: "Asking an Ethereum node and a BNB Smart Chain node for their chain IDs with the same command.",
      },
      keyPoints: [
        "BNB Smart Chain runs the same EVM as Ethereum.",
        "Solidity code and Ethereum tools work unchanged.",
        "It is a separate chain with its own coin, validators and state.",
      ],
    },
    {
      title: "Validators and Proof of Staked Authority",
      explain: [
        "Validators are the computers that produce blocks and agree on the state of the chain. BNB Smart Chain picks them with a system called Proof of Staked Authority.",
        "People stake BNB, meaning they lock it up, behind validator candidates. The candidates with the most stake form a small active set, and its members take turns producing blocks. A validator that misbehaves can lose stake.",
        "A small set of validators can agree quickly, which gives short block times and low fees. The trade-off is that the chain depends on fewer parties than Ethereum, so it is less decentralised.",
      ],
      keyPoints: [
        "Validators are chosen by how much BNB is staked behind them.",
        "A small active set takes turns producing blocks.",
        "The design is fast and cheap but less decentralised than Ethereum.",
      ],
    },
    {
      title: "Accounts and addresses",
      explain: [
        "Accounts work exactly as on Ethereum. A wallet account is controlled by a private key, a contract account is controlled by code, and both have a 20-byte address written as 0x followed by 40 hex characters.",
        "Because the address is derived from the key in the same way, one private key gives you the same address on Ethereum and on BNB Smart Chain. The balances are separate, since each chain keeps its own state.",
        "The chain ID inside every signed transaction ties it to one chain, so a transaction signed for BSC cannot be replayed on Ethereum. Always check which network your wallet is on before sending funds.",
      ],
      example: {
        lang: "Bash",
        code: `# One address, two independent balances. ADDR is your wallet address.
cast balance $ADDR --ether --rpc-url https://ethereum-rpc.publicnode.com   # ETH
cast balance $ADDR --ether --rpc-url https://bsc-dataseed.bnbchain.org     # BNB`,
        caption: "The same address is queried on both chains and returns two unrelated balances.",
      },
      keyPoints: [
        "Address format and key handling are the same as on Ethereum.",
        "One key gives the same address on both chains, with separate balances.",
        "The chain ID stops a transaction being replayed on another chain.",
      ],
    },
  ],
  "eco-bnb-mod-2": [
    {
      title: "Storage works as on Ethereum",
      explain: [
        "Because BNB Smart Chain runs the EVM, contract storage follows the same rules as on Ethereum. Each contract has a table of 32-byte slots. State variables fill slots in the order they are declared, and mapping entries live at slots found by hashing the key.",
        "The compiler produces the same layout for both chains, so the same source gives the same storage positions.",
        "Storage writes remain the most expensive operations in gas terms. Fees are lower on BSC, but habits such as packing small variables and avoiding unneeded writes still pay off, and they keep your code portable.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Box {
    address public owner;                          // slot 0
    uint96 public version;                         // slot 0 too (packed)
    mapping(bytes32 => uint256) public values;     // slot 1

    function set(bytes32 key, uint256 value) external {
        values[key] = value;   // stored at keccak256(abi.encode(key, 1))
    }
}`,
        caption: "This contract has the same storage layout on Ethereum and on BNB Smart Chain.",
      },
      keyPoints: [
        "Storage slots and layout rules are identical to Ethereum.",
        "The same source code gives the same layout on both chains.",
        "Storage writes are still the most costly operations.",
      ],
    },
    {
      title: "Paying gas in BNB",
      explain: [
        "Every transaction on BNB Smart Chain pays a fee in BNB, the chain's native coin. You need some BNB in your wallet even if you only want to move a token.",
        "Gas works the same way as on Ethereum. Each operation uses the same amount of gas, and the fee is gas used times the gas price. What differs is the price, which is usually much lower, so the same call costs far less.",
        "Inside a contract, msg.value and address balances are in BNB, counted in wei. The Solidity unit keyword ether means 10 to the power 18 wei, so on this chain 1 ether in code is 1 BNB.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Entry {
    uint256 public constant PRICE = 0.01 ether;   // 0.01 BNB on this chain

    function join() external payable {
        require(msg.value == PRICE, "send exactly 0.01 BNB");
    }
}`,
        caption: "On BNB Smart Chain, msg.value and the ether keyword refer to BNB.",
      },
      keyPoints: [
        "Fees are paid in BNB.",
        "Gas amounts match Ethereum; the gas price is usually lower.",
        "msg.value is BNB in wei, and 1 ether in code means 1 BNB.",
      ],
    },
    {
      title: "Short block times",
      explain: [
        "BNB Smart Chain produces blocks much more often than Ethereum's one block every twelve seconds, and network upgrades have shortened the interval further over time. Transactions confirm quickly, which feels good to users.",
        "For a developer, it means block numbers are a poor clock. A delay written as a number of blocks lasts a different real time on each chain, and changes whenever the block time changes.",
        "Measure time with block.timestamp, which is in seconds, and do not assume it increases with every block. Faster blocks also give trading bots more chances to react, so price-sensitive functions need limits.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Lock {
    uint256 public immutable unlockTime;

    constructor() {
        // Good: real time. Do not write block.number + N for a delay.
        unlockTime = block.timestamp + 7 days;
    }

    function isUnlocked() external view returns (bool) {
        return block.timestamp >= unlockTime;
    }
}`,
        caption: "A lock measured in seconds behaves the same on any chain, whatever its block time.",
      },
      keyPoints: [
        "Blocks arrive much faster than on Ethereum.",
        "Do not use block numbers to measure time.",
        "Use block.timestamp for delays and deadlines.",
      ],
    },
    {
      title: "BEP-20 tokens",
      explain: [
        "BEP-20 is the token standard on BNB Smart Chain. It uses the same interface as Ethereum's ERC-20: balanceOf, transfer, approve, transferFrom, allowance and totalSupply, with the same events. Token code written for Ethereum deploys here as it is.",
        "The BEP-20 specification adds one function, getOwner, which returns the account that controls the token.",
        "A token with the same name on two chains is two separate contracts. They can differ in details such as the number of decimals, so always read decimals from the token instead of assuming a value.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IBEP20 {
    function totalSupply() external view returns (uint256);
    function decimals() external view returns (uint8);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
    function getOwner() external view returns (address);   // BEP-20 addition
}`,
        caption: "The BEP-20 interface is the ERC-20 interface plus getOwner.",
      },
      keyPoints: [
        "BEP-20 uses the same interface as ERC-20.",
        "getOwner is the one extra function in the BEP-20 specification.",
        "Read decimals from each token; the same asset can differ between chains.",
      ],
    },
  ],
  "eco-bnb-mod-3": [
    {
      title: "Setting the RPC URL and chain ID",
      explain: [
        "An RPC URL is the web address of a node. Your tools send transactions and read data through it. The chain ID is a number that identifies the network and is signed into every transaction.",
        "Switching a project from Ethereum to BNB Smart Chain means changing these two values and nothing else. BSC mainnet has chain ID 56 and BSC Testnet has chain ID 97.",
        "Public RPC endpoints are listed in the BNB Chain documentation. They are fine for learning, but they are rate limited, so serious projects use a node provider. Keep URLs that contain an API key out of your repository.",
      ],
      example: {
        lang: "Text",
        code: `# foundry.toml
[rpc_endpoints]
bsc = "https://bsc-dataseed.bnbchain.org"
bsc_testnet = "https://data-seed-prebsc-1-s1.bnbchain.org:8545"

# Then check the connection:
#   cast chain-id --rpc-url bsc_testnet     -> 97`,
        caption: "Named RPC endpoints in a Foundry config, and a command to confirm the testnet chain ID.",
      },
      keyPoints: [
        "The RPC URL says which node to talk to; the chain ID says which network.",
        "BSC mainnet is chain ID 56 and BSC Testnet is 97.",
        "Only these settings change when moving from Ethereum.",
      ],
    },
    {
      title: "Getting test BNB on BSC Testnet",
      explain: [
        "BSC Testnet is a public practice network. It behaves like mainnet, but its coin, usually written tBNB, has no value. You deploy there first to find problems before real money is involved.",
        "Test BNB comes from a faucet, a website that sends a small amount to an address you give it. The official faucet is linked from the BNB Chain documentation. Faucets limit how much you can claim, and some ask you to sign in or hold a small mainnet balance.",
        "Use a separate wallet for testing. A key that has been pasted into scripts and config files should never hold real funds.",
      ],
      example: {
        lang: "Bash",
        code: `# Create a fresh wallet for testing and note its address
cast wallet new

# After using the faucet, confirm the test BNB arrived
cast balance $ADDR --ether --rpc-url https://data-seed-prebsc-1-s1.bnbchain.org:8545`,
        caption: "Creating a throwaway test wallet and checking its balance on BSC Testnet.",
      },
      keyPoints: [
        "BSC Testnet is a free practice network with valueless tBNB.",
        "A faucet sends test BNB to your address.",
        "Keep test keys and real funds in separate wallets.",
      ],
    },
    {
      title: "Deploying with Foundry or Hardhat",
      explain: [
        "Deploying to BNB Smart Chain uses the same commands as deploying to Ethereum. You compile and then send the deployment transaction to a BSC node, signed by an account that holds BNB for gas.",
        "With Foundry, forge create deploys one contract, and you pass the RPC URL on the command line. With Hardhat, you add a network entry with the URL and chain ID to the config file and select it by name when you run your deploy script.",
        "Deploy to the testnet first, test the contract, then repeat the step on mainnet. Never put a private key in a file that is committed to git.",
      ],
      example: {
        lang: "Bash",
        code: `# Store the test key once in Foundry's encrypted keystore
cast wallet import deployer --interactive

# Deploy to BSC Testnet (bsc_testnet is defined in foundry.toml)
forge create src/Counter.sol:Counter \\
  --rpc-url bsc_testnet \\
  --account deployer \\
  --broadcast`,
        caption: "Deploying a contract to BSC Testnet with forge create, using a keystore account instead of a raw private key.",
      },
      keyPoints: [
        "The deploy commands are the same as for Ethereum.",
        "Only the network settings and the gas coin differ.",
        "Deploy to testnet first and keep private keys out of your repository.",
      ],
    },
    {
      title: "Verifying your contract on the explorer",
      explain: [
        "A block explorer is a website that shows blocks, transactions and contracts. BscScan is the main one for BNB Smart Chain. By default it shows a deployed contract only as raw bytecode.",
        "Verifying means uploading your source code and compiler settings. The explorer compiles them and checks that the result matches the bytecode on-chain. If it does, the source is published on the contract's page.",
        "Verification lets users read what the contract does and call its functions from the explorer. Unverified contracts are widely treated as suspicious. The compiler version, optimizer settings and constructor arguments must match the deployment exactly.",
      ],
      example: {
        lang: "Bash",
        code: `# CONTRACT is the deployed address, API_KEY is your explorer API key
forge verify-contract $CONTRACT src/Counter.sol:Counter \\
  --chain 97 \\
  --etherscan-api-key $API_KEY \\
  --watch`,
        caption: "Submitting source code for verification on the BSC Testnet explorer with forge.",
      },
      keyPoints: [
        "Verification proves the published source matches the deployed bytecode.",
        "Users and other developers rely on verified source to trust a contract.",
        "Compiler settings and constructor arguments must match exactly.",
      ],
    },
  ],
  "eco-bnb-mod-4": [
    {
      title: "The same EVM bugs apply",
      explain: [
        "A contract behaves the same on BNB Smart Chain as on Ethereum, and so do its bugs. Reentrancy, missing access control, tx.origin checks, unchecked call results and bad arithmetic are all just as exploitable here.",
        "Low fees change the economics for attackers. Trying an attack many times, or spamming transactions, costs very little. Many projects on BSC are also copies of existing code, and a copied bug is still a bug.",
        "Apply the same discipline as on Ethereum: check the caller, update state before external calls, test failure cases, use audited libraries, and have important contracts reviewed.",
      ],
      example: {
        lang: "Solidity",
        code: `function withdraw(uint256 amount) external {
    require(balances[msg.sender] >= amount, "insufficient balance");  // check
    balances[msg.sender] -= amount;                                   // effect
    (bool ok, ) = msg.sender.call{value: amount}("");                 // interaction
    require(ok, "BNB transfer failed");
}`,
        caption: "The checks, effects, interactions order protects a BNB withdrawal exactly as it protects an ETH one.",
      },
      keyPoints: [
        "Every EVM vulnerability exists on BNB Smart Chain too.",
        "Cheap transactions make repeated attack attempts affordable.",
        "Copied code brings its bugs along; review what you fork.",
      ],
    },
    {
      title: "Do not use block values as randomness",
      explain: [
        "Contracts sometimes need a random number, for a lottery or a game. It is tempting to build one from block.timestamp, block.number or a block hash. These values are not random. They are public, and the validator producing the block has some influence over them.",
        "An attacker can also write a contract that computes the same number in the same transaction and only plays when it would win. With a small validator set and cheap transactions, this is very practical on BSC.",
        "Use a verifiable random function from an oracle network, which delivers a random value with a proof. A commit and reveal scheme is another option.",
      ],
      example: {
        lang: "Solidity",
        code: `// Bad: everyone can compute this, and an attacking contract can
// calculate it first and enter only when it wins.
function pickWinnerBad() external {
    uint256 random = uint256(
        keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender))
    );
    winner = players[random % players.length];
}`,
        caption: "A lottery that derives its winner from block values, which any attacker can predict.",
      },
      keyPoints: [
        "Block values are public and partly controlled by validators.",
        "Anything a contract can compute, an attacking contract can compute too.",
        "Use an oracle randomness service or a commit and reveal scheme.",
      ],
    },
    {
      title: "Front-running and slippage limits",
      explain: [
        "A transaction is visible to others before or as it is included in a block. Front-running is when someone sees your pending trade and gets their own transaction in first to profit from it. A common form is the sandwich: a bot buys before you, which pushes the price up, and sells right after you.",
        "Slippage is the gap between the price you expected and the price you got. A slippage limit is your defence. The caller passes the minimum amount they will accept, and the contract reverts if the result is lower.",
        "Add a deadline too, so an old transaction cannot be executed later at a bad price.",
      ],
      example: {
        lang: "Solidity",
        code: `function swap(uint256 amountIn, uint256 minAmountOut, uint256 deadline)
    external
    returns (uint256 amountOut)
{
    require(block.timestamp <= deadline, "expired");
    amountOut = _quote(amountIn);
    require(amountOut >= minAmountOut, "slippage too high");
    _settle(msg.sender, amountIn, amountOut);
}`,
        caption: "The swap reverts if it is too late or if the output falls below the caller's minimum.",
      },
      keyPoints: [
        "Bots can reorder or surround your trade to profit from it.",
        "Let the caller set a minimum output and revert below it.",
        "A deadline stops stale transactions from executing later.",
      ],
    },
    {
      title: "Tokens that return false instead of reverting",
      explain: [
        "The token standard says transfer and transferFrom return a boolean for success. Real tokens are inconsistent. Some revert on failure, some return false, and some older ones return nothing at all.",
        "If your contract calls transfer and ignores the result, a failed transfer looks like a success. Your contract might credit a deposit that never arrived or mark a payout as sent.",
        "BNB Smart Chain hosts a very wide range of tokens, so assume nothing. Use OpenZeppelin's SafeERC20 library. Its safeTransfer and safeTransferFrom functions revert unless the token call clearly succeeded.",
      ],
      example: {
        lang: "Solidity",
        code: `import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Vault {
    using SafeERC20 for IERC20;
    mapping(address => uint256) public deposits;

    function deposit(IERC20 token, uint256 amount) external {
        // token.transferFrom(...) alone could fail silently by returning false
        token.safeTransferFrom(msg.sender, address(this), amount);
        deposits[msg.sender] += amount;
    }
}`,
        caption: "SafeERC20 makes a failed token transfer revert instead of passing unnoticed.",
      },
      keyPoints: [
        "Not every token reverts when a transfer fails.",
        "An ignored false return can credit funds that never moved.",
        "Use SafeERC20 for all token transfers.",
      ],
    },
  ],
};
