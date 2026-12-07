import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-base-mod-1": [
    {
      title: "Layer 1 and layer 2",
      explain: [
        "A layer 1 is a blockchain that secures itself. Ethereum is one: its own validators agree on every block. Block space there is limited, so fees rise when many people use it.",
        "A layer 2 is a separate chain that runs transactions itself and then records the results on a layer 1. Base is a layer 2 on Ethereum. You get much lower fees because thousands of Base transactions share the cost of a small amount of Ethereum block space, while Ethereum still acts as the final record.",
      ],
      keyPoints: [
        "Layer 1 chains secure themselves; layer 2 chains rely on a layer 1 for security.",
        "Base runs transactions cheaply and records the results on Ethereum.",
      ],
    },
    {
      title: "Optimistic rollups and the OP Stack",
      explain: [
        "A rollup bundles many layer 2 transactions and posts their data to the layer 1. An optimistic rollup assumes each posted result is correct unless someone proves it wrong. There is a challenge period during which anyone can dispute a bad result with a fault proof, which is a check run on Ethereum.",
        "The OP Stack is the open source software that Optimism built for running such a rollup. Base uses it, as do several other chains. Because they share the same code, tools and contract addresses for system contracts are mostly the same across OP Stack chains.",
      ],
      keyPoints: [
        "Optimistic rollups accept results by default and allow challenges for a set period.",
        "Base is built on the OP Stack, the same software used by OP Mainnet.",
      ],
    },
    {
      title: "The sequencer",
      explain: [
        "The sequencer is the server that receives Base transactions, puts them in order and produces blocks. It answers within a couple of seconds, which is why Base feels fast. It then posts the transaction data to Ethereum in batches.",
        "Base currently has a single sequencer, operated by Coinbase. It cannot forge your signature or steal funds, but it does choose the order of transactions and it can go offline. A confirmation from the sequencer is a promise; the transaction is only as final as Ethereum once its data has been posted and settled there.",
      ],
      keyPoints: [
        "The sequencer orders transactions and builds Base blocks.",
        "It is a single operator today, so plan for delays or downtime.",
        "It cannot sign transactions for you or change contract rules.",
      ],
    },
    {
      title: "Same EVM, same accounts",
      explain: [
        "Base runs the EVM, the same virtual machine that executes contracts on Ethereum. Solidity code compiles the same way and behaves almost identically. Your private key also gives you the same address on both chains, and fees are paid in ETH.",
        "What differs is the chain ID, a number that identifies the network inside each signed transaction. Balances and contracts are also separate: a contract deployed on Ethereum does not exist on Base until someone deploys it there, and it may end up at a different address.",
      ],
      example: {
        lang: "Bash",
        code: `# Ask each network for its chain ID (cast ships with Foundry)
cast chain-id --rpc-url https://mainnet.base.org
# 8453

cast chain-id --rpc-url https://sepolia.base.org
# 84532`,
        caption: "Base mainnet and the Base Sepolia testnet are told apart by their chain IDs.",
      },
      keyPoints: [
        "Solidity contracts and Ethereum wallets work on Base without changes.",
        "Each chain has its own chain ID, balances and deployed contracts.",
      ],
    },
  ],
  "eco-base-mod-2": [
    {
      title: "Storage works as on Ethereum",
      explain: [
        "A contract on Base stores its state variables in numbered 32-byte slots, exactly as on Ethereum. Mappings, arrays and structs use the same layout rules, so a contract you already understand keeps its data in the same places.",
        "This matters for tools and upgrades. Storage readers, proxy patterns and audits that rely on slot positions carry over unchanged. Writing to storage is still the most expensive thing a contract does on the layer 2, even though the price in ETH is far lower.",
      ],
      example: {
        lang: "Bash",
        code: `# Read storage slot 0 of a contract on Base.
# Slots are numbered from 0 in the order variables are declared.
cast storage <CONTRACT_ADDRESS> 0 --rpc-url https://mainnet.base.org`,
        caption: "The same command that reads a slot on Ethereum works on Base with a different RPC URL.",
      },
      keyPoints: [
        "Slot layout on Base matches Ethereum.",
        "Storage writes remain the costliest operation, only cheaper in absolute terms.",
      ],
    },
    {
      title: "The L2 execution fee and the L1 data fee",
      explain: [
        "Every Base transaction pays two fees, both in ETH. The L2 execution fee covers the gas your transaction uses on Base, priced like Ethereum gas with a base fee and an optional tip.",
        "The L1 data fee covers your share of posting the transaction data to Ethereum. It depends on the size of your transaction and on Ethereum's current prices, not on how much computation you do. A system contract called GasPriceOracle lets you estimate it. Wallets add both parts together and show one total.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IGasPriceOracle {
    function getL1Fee(bytes memory data) external view returns (uint256);
}

contract FeeEstimator {
    IGasPriceOracle constant ORACLE =
        IGasPriceOracle(0x420000000000000000000000000000000000000F);

    function l1FeeFor(bytes calldata txData) external view returns (uint256) {
        return ORACLE.getL1Fee(txData);
    }
}`,
        caption: "The GasPriceOracle system contract estimates the L1 data fee for a given transaction payload.",
      },
      keyPoints: [
        "Total fee = L2 execution fee + L1 data fee, both paid in ETH.",
        "The L1 data fee grows with transaction size, so smaller calldata is cheaper.",
      ],
    },
    {
      title: "Deposits from Ethereum",
      explain: [
        "A deposit moves ETH or tokens from Ethereum to Base. You send the asset to a bridge contract on Ethereum, which locks it. The Base node sees that event and credits the same amount to your address on Base, usually within a few minutes.",
        "Deposits are also how Ethereum contracts send messages to Base. Because the deposit is recorded on Ethereum itself, the sequencer cannot ignore it forever: the protocol requires deposits to be included.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IL1StandardBridge {
    function bridgeETH(uint32 minGasLimit, bytes calldata extraData)
        external
        payable;
}

contract Depositor {
    IL1StandardBridge public immutable bridge;
    constructor(IL1StandardBridge _bridge) { bridge = _bridge; }

    function depositToBase() external payable {
        bridge.bridgeETH{value: msg.value}(200_000, "");
    }
}`,
        caption: "An Ethereum contract forwards ETH to the standard bridge, which credits it on Base.",
      },
      keyPoints: [
        "Deposits lock assets on Ethereum and credit them on Base.",
        "They arrive in minutes and cannot be censored by the sequencer indefinitely.",
      ],
    },
    {
      title: "Withdrawals and the waiting period",
      explain: [
        "A withdrawal moves assets from Base back to Ethereum through the official bridge. It takes three steps: start the withdrawal on Base, prove it on Ethereum once the Base state has been posted, then finalize it on Ethereum after the challenge period ends.",
        "The challenge period is about seven days. It exists so that anyone has time to dispute an incorrect state before funds are released. Third-party bridges can be faster because they pay you from their own funds and take on the wait themselves, usually for a fee and with their own risks.",
      ],
      keyPoints: [
        "Official withdrawals go through three steps: initiate, prove, finalize.",
        "Expect roughly a week before funds are available on Ethereum.",
        "Design apps so users are not surprised by the delay.",
      ],
    },
  ],
  "eco-base-mod-3": [
    {
      title: "Configuring Foundry or Hardhat for Base",
      explain: [
        "Base needs no special compiler or plugin. You point your existing tool at a Base RPC URL, which is the web address of a node that accepts your requests. In Foundry this goes in the foundry.toml file; in Hardhat you add a network entry with the same URL and your account.",
        "Public RPC URLs are fine for learning but are rate limited. For anything serious, use an endpoint from a node provider. Keep private keys out of config files: load them from an environment variable or an encrypted keystore.",
      ],
      example: {
        lang: "TOML",
        code: `# foundry.toml
[profile.default]
src = "src"
out = "out"

[rpc_endpoints]
base = "https://mainnet.base.org"
base_sepolia = "https://sepolia.base.org"`,
        caption: "Named RPC endpoints let you pass --rpc-url base_sepolia instead of the full URL.",
      },
      keyPoints: [
        "Only the RPC URL and chain ID change when you target Base.",
        "Never commit a private key to your repository.",
      ],
    },
    {
      title: "Testing on Base Sepolia",
      explain: [
        "Base Sepolia is the Base test network. Its ETH has no value and comes from faucets, which are sites that hand out test coins. It runs the same software as mainnet, so a contract that works there should behave the same after launch.",
        "Run your unit tests locally first because they are instant. Then use a fork test, which copies the live testnet state into a local simulation, to check your code against real deployed contracts before you spend anything.",
      ],
      example: {
        lang: "Bash",
        code: `# Local unit tests
forge test

# Run the same tests against a copy of Base Sepolia state
forge test --fork-url https://sepolia.base.org`,
        caption: "A fork test runs your tests against live testnet state without sending transactions.",
      },
      keyPoints: [
        "Base Sepolia uses free test ETH from a faucet.",
        "Test locally, then on a fork, then on the testnet itself.",
      ],
    },
    {
      title: "Deploying your contract",
      explain: [
        "Deploying sends a transaction that contains your compiled contract. The network runs the constructor and stores the code at a new address. On Base this is the same process as on Ethereum, only cheaper and faster.",
        "With Foundry, forge create deploys one contract. Import your key into an encrypted keystore once, then refer to it by name. Save the address that is printed: you need it to verify the code and to call the contract.",
      ],
      example: {
        lang: "Bash",
        code: `# One time: store your key in an encrypted keystore
cast wallet import deployer --interactive

# Deploy to Base Sepolia
forge create src/Counter.sol:Counter \\
  --rpc-url base_sepolia \\
  --account deployer \\
  --broadcast`,
        caption: "forge create compiles the contract and sends the deployment transaction to Base Sepolia.",
      },
      keyPoints: [
        "Deployment on Base is a normal EVM contract creation transaction.",
        "Record the deployed address from the command output.",
      ],
    },
    {
      title: "Verifying on Basescan",
      explain: [
        "Basescan is a block explorer for Base, a website that shows blocks, transactions and contracts. Verifying means uploading your source code so the explorer can compile it and confirm that it matches the deployed bytecode.",
        "Once verified, anyone can read the code and call functions from the explorer page. Users and auditors expect this. Verification needs the exact compiler version, optimizer settings and constructor arguments used at deployment, which Foundry reads from your project.",
      ],
      example: {
        lang: "Bash",
        code: `forge verify-contract <DEPLOYED_ADDRESS> src/Counter.sol:Counter \\
  --chain base-sepolia \\
  --etherscan-api-key <YOUR_API_KEY> \\
  --watch`,
        caption: "Foundry submits the source and settings to the explorer and waits for the result.",
      },
      keyPoints: [
        "Verification proves the published source matches the on-chain bytecode.",
        "Compiler settings and constructor arguments must match the deployment exactly.",
      ],
    },
  ],
  "eco-base-mod-4": [
    {
      title: "Checking who sent a cross-chain message",
      explain: [
        "Messages from Ethereum arrive on Base through a system contract called the L2 cross-domain messenger. It calls your function on behalf of the Ethereum sender. Inside that call, msg.sender is the messenger, not the original sender.",
        "Your function must check two things: that the caller is the official messenger, and that the messenger reports the Ethereum address you trust as the original sender. If you skip either check, anyone can call the function directly or send a message from their own contract and your code will accept it.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IMessenger {
    function xDomainMessageSender() external view returns (address);
}
contract L2Receiver {
    IMessenger constant MESSENGER =
        IMessenger(0x4200000000000000000000000000000000000007);
    address public l1Sender; // trusted L1 contract, set at deployment
    uint256 public value;
    function setValue(uint256 v) external {
        require(msg.sender == address(MESSENGER), "not messenger");
        require(MESSENGER.xDomainMessageSender() == l1Sender, "wrong L1 sender");
        value = v;
    }
}`,
        caption: "The receiver accepts a call only from the messenger and only when the original sender is the trusted L1 contract.",
      },
      keyPoints: [
        "Check that msg.sender is the official messenger.",
        "Check that xDomainMessageSender is the L1 contract you expect.",
      ],
    },
    {
      title: "Address aliasing for L1 contracts",
      explain: [
        "An Ethereum contract can also call Base directly through the deposit system, without the messenger. In that case the sender address seen on Base is changed by adding a fixed offset. This is called address aliasing.",
        "It exists because a contract on Ethereum and a contract on Base can share an address while running different code. Without aliasing, one could pretend to be the other. If your Base contract expects a direct call from an L1 contract, compare msg.sender with the aliased address. Ordinary wallet addresses are not aliased.",
      ],
      example: {
        lang: "Solidity",
        code: `library AddressAlias {
    uint160 constant OFFSET =
        uint160(0x1111000000000000000000000000000000001111);

    function applyL1ToL2Alias(address l1) internal pure returns (address) {
        unchecked {
            return address(uint160(l1) + OFFSET);
        }
    }
}`,
        caption: "Adding the fixed offset gives the address an L1 contract appears as when it calls Base directly.",
      },
      keyPoints: [
        "Direct calls from L1 contracts arrive from an aliased address.",
        "Compare against the aliased address, not the original one.",
        "Messages sent through the messenger are checked with xDomainMessageSender instead.",
      ],
    },
    {
      title: "When the sequencer is down",
      explain: [
        "If the sequencer stops, normal transactions on Base stop too. Users can still force a transaction through Ethereum, but it is slow and few people do it. When the sequencer returns, a backlog of transactions runs in quick succession.",
        "This is dangerous for lending and trading contracts. Prices may have moved while nobody could react, so users could be liquidated unfairly. Chainlink publishes a sequencer uptime feed that reports whether the sequencer is up and when it came back. Check it, and wait for a grace period after a restart before acting on prices.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IFeed {
    function latestRoundData()
        external view returns (uint80, int256, uint256, uint256, uint80);
}
contract SequencerCheck {
    IFeed public uptimeFeed; // sequencer uptime feed, set at deployment
    uint256 constant GRACE = 1 hours;
    function requireSequencerUp() public view {
        (, int256 answer, uint256 startedAt, , ) = uptimeFeed.latestRoundData();
        require(answer == 0, "sequencer down");
        require(block.timestamp - startedAt > GRACE, "grace period");
    }
}`,
        caption: "An answer of 0 means the sequencer is up, and startedAt says when that status began.",
      },
      keyPoints: [
        "A sequencer outage pauses most activity on Base.",
        "Check the uptime feed and apply a grace period after it recovers.",
      ],
    },
    {
      title: "Stale price feeds",
      explain: [
        "A price feed is a contract that reports an asset price supplied by an oracle network. Each answer comes with the time it was last updated. A stale price is one that is too old to trust, for example because updates stopped during an outage.",
        "Using a stale price lets people borrow or trade at a rate that no longer matches the market. Always read the update time and reject answers older than a limit that suits the feed. Also reject zero or negative prices.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IFeed {
    function latestRoundData()
        external view returns (uint80, int256, uint256, uint256, uint80);
}
contract PriceReader {
    IFeed public feed; // price feed, set at deployment
    uint256 constant MAX_AGE = 1 hours;
    function price() external view returns (uint256) {
        (, int256 answer, , uint256 updatedAt, ) = feed.latestRoundData();
        require(answer > 0, "bad price");
        require(block.timestamp - updatedAt <= MAX_AGE, "stale price");
        return uint256(answer);
    }
}`,
        caption: "The contract rejects a price that is not positive or that was updated too long ago.",
      },
      keyPoints: [
        "Check updatedAt on every price read.",
        "Pick a maximum age that fits how often the feed normally updates.",
      ],
    },
  ],
};
