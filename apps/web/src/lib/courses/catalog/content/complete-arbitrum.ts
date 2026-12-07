import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-arbitrum-mod-1": [
    {
      title: "An optimistic rollup on Ethereum",
      explain: [
        "Arbitrum is a layer 2, a chain that runs transactions itself and records them on Ethereum. It is a rollup: transaction data is posted to Ethereum in compressed batches, so anyone can rebuild the Arbitrum state from Ethereum alone.",
        "It is optimistic, meaning posted results are accepted unless challenged. During a challenge period of about a week, a validator can dispute a wrong result and Ethereum decides who is right. Users get low fees and quick confirmations, with Ethereum as the final judge.",
      ],
      keyPoints: [
        "Arbitrum executes transactions off Ethereum and posts the data to Ethereum.",
        "Results can be challenged for about a week before they are final on L1.",
      ],
    },
    {
      title: "The Nitro stack and the sequencer",
      explain: [
        "Nitro is the software that runs Arbitrum chains. At its core is a version of Geth, the most used Ethereum client, so EVM contracts behave as they do on Ethereum. Around it sits ArbOS, which handles layer 2 jobs such as fee accounting and cross-chain messages.",
        "The sequencer receives transactions, orders them and returns a result in well under a second. It then posts batches to Ethereum. If the sequencer ignores you, you can submit a transaction through a contract on Ethereum called the delayed inbox, and it must be included after a delay.",
      ],
      example: {
        lang: "Bash",
        code: `# Arbitrum One answers the same JSON-RPC calls as Ethereum
cast chain-id --rpc-url https://arb1.arbitrum.io/rpc
# 42161

cast block-number --rpc-url https://arb1.arbitrum.io/rpc`,
        caption: "Standard Ethereum tools talk to an Arbitrum node without changes.",
      },
      keyPoints: [
        "Nitro combines Geth's EVM with ArbOS for layer 2 features.",
        "The sequencer gives fast confirmations; the delayed inbox is the fallback.",
      ],
    },
    {
      title: "Stylus: contracts compiled to WebAssembly",
      explain: [
        "Stylus lets you write Arbitrum contracts in languages that compile to WebAssembly, a compact binary format also called Wasm. Rust is the best supported. Stylus contracts run next to Solidity contracts on the same chain.",
        "Wasm code is usually cheaper for heavy computation and memory use, which helps with tasks like cryptography. A Stylus contract exposes the same kind of interface as a Solidity one, so callers do not need to know which language it was written in.",
      ],
      example: {
        lang: "Rust",
        code: `use stylus_sdk::{alloy_primitives::U256, prelude::*};

sol_storage! {
    #[entrypoint]
    pub struct Counter { uint256 number; }
}
#[public]
impl Counter {
    pub fn number(&self) -> U256 { self.number.get() }
    pub fn increment(&mut self) {
        let n = self.number.get();
        self.number.set(n + U256::from(1));
    }
}`,
        caption: "A Stylus counter in Rust with one storage value and two public methods.",
      },
      keyPoints: [
        "Stylus contracts are written in languages such as Rust and compiled to Wasm.",
        "They live alongside Solidity contracts and expose the same style of interface.",
      ],
    },
    {
      title: "Arbitrum precompiles such as ArbSys",
      explain: [
        "A precompile is a contract built into the chain at a fixed address. Arbitrum adds its own precompiles for layer 2 features. You call them like any contract, through a Solidity interface.",
        "ArbSys is the one you will meet first. It returns the Arbitrum block number and lets a contract send a message to Ethereum. Others report gas prices or manage retryable tickets. These addresses exist only on Arbitrum chains, so code that calls them will fail on other networks.",
      ],
      example: {
        lang: "Solidity",
        code: `interface ArbSys {
    function arbBlockNumber() external view returns (uint256);
}

contract BlockReader {
    ArbSys constant ARB_SYS = ArbSys(address(100));

    function l2Block() external view returns (uint256) {
        return ARB_SYS.arbBlockNumber();
    }
}`,
        caption: "ArbSys lives at address 100 (0x64) and returns the Arbitrum block number.",
      },
      keyPoints: [
        "Precompiles are system contracts at fixed addresses.",
        "ArbSys gives the L2 block number and sends messages to L1.",
        "Calls to Arbitrum precompiles do not work on other chains.",
      ],
    },
  ],
  "eco-arbitrum-mod-2": [
    {
      title: "Shared state for Solidity and Stylus",
      explain: [
        "Solidity and Stylus contracts live in the same world. They have ordinary addresses, hold ETH and tokens the same way, and store data in the same kind of 32-byte slots. A transaction can pass through both kinds of contract and still succeed or fail as one unit.",
        "Because both use the standard ABI, the format for encoding function calls, a Solidity contract calls a Stylus contract through a normal interface. This lets you move one heavy function to Rust while the rest of your system stays in Solidity.",
      ],
      example: {
        lang: "Solidity",
        code: `// The target may be written in Rust; the caller cannot tell.
interface ICounter {
    function number() external view returns (uint256);
    function increment() external;
}

contract Caller {
    function bump(ICounter counter) external returns (uint256) {
        counter.increment();
        return counter.number();
    }
}`,
        caption: "A Solidity contract calls a Stylus contract through an ordinary interface.",
      },
      keyPoints: [
        "Both contract types share addresses, balances and storage rules.",
        "Calls between them use the normal ABI and are atomic.",
      ],
    },
    {
      title: "L2 gas plus the cost of L1 data",
      explain: [
        "An Arbitrum fee covers two costs. One is the computation and storage your transaction uses on Arbitrum. The other is your share of posting the transaction data to Ethereum.",
        "Arbitrum shows both as a single gas figure. The cost of the Ethereum data is converted into extra units of gas at the current L2 gas price and added to the gas used. This is why gas estimates can be higher than on Ethereum for the same call, and why they change when Ethereum prices move. Always estimate gas against an Arbitrum node.",
      ],
      example: {
        lang: "Bash",
        code: `# Ask the ArbGasInfo precompile for its estimate of the L1 base fee
cast call 0x000000000000000000000000000000000000006C \\
  "getL1BaseFeeEstimate()(uint256)" \\
  --rpc-url https://arb1.arbitrum.io/rpc`,
        caption: "The ArbGasInfo precompile exposes the L1 price that feeds into Arbitrum fees.",
      },
      keyPoints: [
        "Fees pay for L2 execution and for L1 data.",
        "The L1 part is folded into the gas used, so do not hard-code gas limits from Ethereum.",
      ],
    },
    {
      title: "Retryable tickets: messages from L1 to L2",
      explain: [
        "A retryable ticket is how a contract on Ethereum calls a contract on Arbitrum. You create it by calling the Inbox contract on Ethereum with the target address, the call data, and ETH to cover the L2 call and its fees.",
        "Arbitrum tries to run the call automatically. If that attempt fails, for example because the gas price rose, the ticket stays in a buffer for about a week. During that time anyone can redeem it, meaning run it again by paying the gas. If nobody does, it expires.",
      ],
      example: {
        lang: "Solidity",
        code: `interface IInbox {
    function createRetryableTicket(
        address to,
        uint256 l2CallValue,
        uint256 maxSubmissionCost,
        address excessFeeRefundAddress,
        address callValueRefundAddress,
        uint256 gasLimit,
        uint256 maxFeePerGas,
        bytes calldata data
    ) external payable returns (uint256);
}`,
        caption: "The Inbox function an L1 contract calls to create a message for Arbitrum.",
      },
      keyPoints: [
        "Retryable tickets carry calls from Ethereum to Arbitrum.",
        "A failed ticket can be redeemed manually for about a week, then it expires.",
        "Monitor your tickets so a failed one is not forgotten.",
      ],
    },
    {
      title: "What block.number means on Arbitrum",
      explain: [
        "Inside a contract on Arbitrum, block.number does not return the Arbitrum block number. It returns an approximate Ethereum block number, updated from time to time by the sequencer. Arbitrum's own blocks are produced far more often and are counted separately.",
        "To get the Arbitrum block number, call the ArbSys precompile. This matters for any code that counts blocks, such as voting periods or reward schedules. The block.timestamp value is the time set by the sequencer and behaves as you would expect.",
      ],
      example: {
        lang: "Solidity",
        code: `interface ArbSys {
    function arbBlockNumber() external view returns (uint256);
}

contract TwoNumbers {
    function both() external view returns (uint256 l1Approx, uint256 l2) {
        l1Approx = block.number;                  // approximate Ethereum block
        l2 = ArbSys(address(100)).arbBlockNumber(); // Arbitrum block
    }
}`,
        caption: "The two values differ: one tracks Ethereum blocks, the other Arbitrum blocks.",
      },
      keyPoints: [
        "block.number is an approximate L1 block number on Arbitrum.",
        "Use ArbSys.arbBlockNumber for the L2 block number.",
      ],
    },
  ],
  "eco-arbitrum-mod-3": [
    {
      title: "Configuring Foundry for Arbitrum",
      explain: [
        "Solidity contracts need no changes to build for Arbitrum. You only tell Foundry where the network is by adding an RPC URL, the address of a node that takes your requests. Arbitrum One is the main network and Arbitrum Sepolia is the testnet.",
        "Local Foundry tests run on a plain EVM, which has no Arbitrum precompiles. If your contract calls ArbSys or another precompile, test it against a fork of the real network or a local Nitro node instead.",
      ],
      example: {
        lang: "TOML",
        code: `# foundry.toml
[profile.default]
src = "src"
out = "out"

[rpc_endpoints]
arbitrum = "https://arb1.arbitrum.io/rpc"
arbitrum_sepolia = "https://sepolia-rollup.arbitrum.io/rpc"`,
        caption: "Named endpoints for Arbitrum One and the Arbitrum Sepolia testnet.",
      },
      keyPoints: [
        "Only the RPC URL changes in your Foundry setup.",
        "Precompile calls need a fork or a Nitro node, not the default local EVM.",
      ],
    },
    {
      title: "Running a local Nitro devnode",
      explain: [
        "A Nitro devnode is a small Arbitrum chain that runs on your own machine inside Docker. It includes the Arbitrum precompiles and supports Stylus, so it behaves like the real network where a generic local EVM would not.",
        "The official nitro-devnode repository provides a script that starts the node and sets up an account that already holds ETH. Use it to try deployments and Stylus contracts without waiting for a testnet or needing faucet funds.",
      ],
      example: {
        lang: "Bash",
        code: `git clone https://github.com/OffchainLabs/nitro-devnode.git
cd nitro-devnode
./run-dev-node.sh

# In another terminal: the node listens on port 8547
cast chain-id --rpc-url http://localhost:8547`,
        caption: "The script starts a local Arbitrum chain that tools reach at localhost:8547.",
      },
      keyPoints: [
        "The devnode gives you real Arbitrum behaviour locally.",
        "It needs Docker and comes with a funded development account.",
      ],
    },
    {
      title: "Deploying to the Arbitrum testnet",
      explain: [
        "Arbitrum Sepolia is the public test network. You need a little test ETH there, which you get from a faucet or by bridging Sepolia ETH across. Its chain ID is 421614.",
        "Deployment is the same contract creation transaction as on Ethereum. Let the tool estimate gas instead of fixing a number, since the estimate includes the L1 data cost. Afterwards you can verify the source on the Arbiscan explorer so others can read it.",
      ],
      example: {
        lang: "Bash",
        code: `# Key stored earlier with: cast wallet import deployer --interactive
forge create src/Counter.sol:Counter \\
  --rpc-url arbitrum_sepolia \\
  --account deployer \\
  --broadcast`,
        caption: "forge create sends the deployment transaction to Arbitrum Sepolia.",
      },
      keyPoints: [
        "Get test ETH on Arbitrum Sepolia before deploying.",
        "Let the node estimate gas so the L1 data cost is included.",
      ],
    },
    {
      title: "Building Stylus contracts with cargo-stylus",
      explain: [
        "cargo-stylus is a command-line tool that plugs into Cargo, the Rust build tool. It creates Stylus projects, checks that a compiled contract is valid, and deploys it.",
        "The check command compiles your Rust to Wasm and confirms the chain would accept it, without spending anything. The deploy command uploads the code and activates it, a one-time step that prepares the Wasm to run on chain. Run check often and deploy to a devnode or testnet first.",
      ],
      example: {
        lang: "Bash",
        code: `cargo install cargo-stylus
rustup target add wasm32-unknown-unknown

cargo stylus new my-counter
cd my-counter
cargo stylus check --endpoint http://localhost:8547
cargo stylus deploy --endpoint http://localhost:8547 \\
  --private-key-path ./dev-key.txt`,
        caption: "Create a Stylus project, check it against a node, then deploy it.",
      },
      keyPoints: [
        "cargo stylus check validates a contract without deploying.",
        "cargo stylus deploy uploads and activates the Wasm code.",
      ],
    },
  ],
  "eco-arbitrum-mod-4": [
    {
      title: "Refund addresses on retryable tickets",
      explain: [
        "A retryable ticket takes two refund addresses on Arbitrum. The excess fee refund address receives any fee money that was not used. The call value refund address receives the ETH meant for the call if the ticket expires or is cancelled, and it is also allowed to cancel the ticket.",
        "Set both to an address you control on Arbitrum. A common mistake is passing an Ethereum contract address that nobody controls on L2, which locks the refund. Another is letting a user-supplied address be the call value refund address, which lets that user cancel your message.",
      ],
      example: {
        lang: "Solidity",
        code: `// Inside an L1 contract that sends a message to Arbitrum
inbox.createRetryableTicket{value: msg.value}(
    l2Target,
    0,                 // l2CallValue
    maxSubmissionCost,
    l2RefundWallet,    // excessFeeRefundAddress: controlled on L2
    l2RefundWallet,    // callValueRefundAddress: can cancel the ticket
    gasLimit,
    maxFeePerGas,
    data
);`,
        caption: "Both refund parameters point to a wallet the project controls on Arbitrum.",
      },
      keyPoints: [
        "Leftover funds go to the refund addresses on L2.",
        "The call value refund address can cancel the ticket, so never let strangers set it.",
      ],
    },
    {
      title: "Address aliasing for L1 contracts",
      explain: [
        "When an Ethereum contract sends a message to Arbitrum, the sender seen on Arbitrum is not its real address. A fixed offset is added to it. This is address aliasing.",
        "The reason is safety. The same address can hold different code on each chain, so without aliasing an L2 contract could be fooled by a look-alike. Your Arbitrum contract should compute the alias of the trusted L1 contract and compare it with msg.sender. Messages sent from ordinary wallets are not aliased.",
      ],
      example: {
        lang: "Solidity",
        code: `contract L2Receiver {
    uint160 constant OFFSET =
        uint160(0x1111000000000000000000000000000000001111);
    address public immutable l1Sender;

    constructor(address _l1Sender) { l1Sender = _l1Sender; }

    function fromL1() external view {
        address aliased;
        unchecked { aliased = address(uint160(l1Sender) + OFFSET); }
        require(msg.sender == aliased, "not from L1 contract");
    }
}`,
        caption: "The receiver compares msg.sender with the aliased form of the trusted L1 contract.",
      },
      keyPoints: [
        "L1 contract senders appear on L2 with a fixed offset added.",
        "Authorise the aliased address, not the raw L1 address.",
      ],
    },
    {
      title: "Timing logic and block numbers",
      explain: [
        "Contracts moved from Ethereum often measure time in blocks, assuming a block about every twelve seconds. On Arbitrum that assumption breaks in two ways. block.number follows Ethereum only roughly and can stay the same across many Arbitrum blocks. The real Arbitrum block count grows much faster.",
        "A lock or voting period based on either number can end far too early or behave unevenly. Use block.timestamp for durations. It is set by the sequencer within allowed bounds and is the reliable clock for deadlines, vesting and cooldowns.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Lock {
    uint256 public immutable unlockTime;

    constructor(uint256 duration) {
        // Seconds, not blocks
        unlockTime = block.timestamp + duration;
    }

    function withdraw() external view {
        require(block.timestamp >= unlockTime, "still locked");
        // release funds here
    }
}`,
        caption: "A deadline measured in seconds behaves the same on Ethereum and Arbitrum.",
      },
      keyPoints: [
        "Do not assume twelve-second blocks on Arbitrum.",
        "Use block.timestamp for anything measured in time.",
      ],
    },
    {
      title: "Stale price feeds when the sequencer is down",
      explain: [
        "If the sequencer goes offline, price feeds on Arbitrum stop updating because the oracle's transactions cannot get in. The last price stays on chain and looks valid, although the market may have moved a lot.",
        "When the sequencer returns, fast actors can use those old prices before updates land. Chainlink provides a sequencer uptime feed for Arbitrum. Read it before using a price: refuse to act while the sequencer is down, and for a grace period after it restarts. Also check the age of the price itself.",
      ],
      example: {
        lang: "Solidity",
        code: `// uptime and priceFeed are Chainlink feed contracts set at deployment.
// Both expose latestRoundData().
function price() external view returns (int256 p) {
    (, int256 down, uint256 since, , ) = uptime.latestRoundData();
    require(down == 0, "sequencer down");
    require(block.timestamp - since > 1 hours, "grace period");

    uint256 updatedAt;
    (, p, , updatedAt, ) = priceFeed.latestRoundData();
    require(p > 0, "bad price");
    require(block.timestamp - updatedAt < 1 hours, "stale price");
}`,
        caption: "The price is used only if the sequencer has been up for a while and the price is recent.",
      },
      keyPoints: [
        "Prices freeze while the sequencer is down.",
        "Check the uptime feed, a grace period and the price age together.",
      ],
    },
  ],
};
