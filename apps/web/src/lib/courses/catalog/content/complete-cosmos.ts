import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-cosmos-mod-1": [
    {
      title: "Many chains built with the Cosmos SDK",
      explain: [
        "Cosmos is not one blockchain. It is a family of independent chains built with the same toolkit, the Cosmos SDK. Each chain has its own validators, its own token and its own rules. Cosmos Hub, Osmosis and Neutron are examples.",
        "The SDK is made of modules: ready-made parts for things like token balances, staking and governance. A chain picks the modules it wants and can add its own. Blocks are agreed on with a consensus engine called CometBFT, which gives fast finality.",
        "The chains connect through IBC, the Inter-Blockchain Communication protocol. It lets them send tokens and data to each other without a central bridge operator.",
      ],
      keyPoints: [
        "Cosmos is a network of separate chains that share a toolkit.",
        "Each chain is assembled from Cosmos SDK modules.",
        "IBC is the standard way these chains talk to each other.",
      ],
    },
    {
      title: "CosmWasm: WebAssembly contracts",
      explain: [
        "The Cosmos SDK does not include smart contracts by default. CosmWasm is a module that adds them. A chain that includes it lets anyone upload and run contracts, depending on that chain's rules.",
        "Contracts are compiled to WebAssembly, or Wasm, a compact binary format that runs in a sandbox. They are almost always written in Rust, using a library called cosmwasm-std for types and chain access.",
        "Because CosmWasm is the same module on every chain that uses it, a contract written for one chain usually runs on another with little or no change. What differs is the chain's token names and extra features.",
      ],
      keyPoints: [
        "CosmWasm is a Cosmos SDK module that adds smart contracts.",
        "Contracts are written in Rust and compiled to WebAssembly.",
        "The same contract code can run on many CosmWasm chains.",
      ],
    },
    {
      title: "The actor model: contracts send messages",
      explain: [
        "In CosmWasm a contract never calls another contract in the middle of its own function. Instead, each contract is an actor: it receives a message, updates its own state and returns a response.",
        "That response may contain new messages, for example send these tokens or execute that contract. The chain delivers them only after the current function has finished and its state is saved.",
        "This removes the classic reentrancy bug, where a contract is called back while it is half-way through its work. If any message in the chain fails, the whole transaction is rolled back by default.",
      ],
      example: {
        lang: "Rust",
        code: `let payout = BankMsg::Send {
    to_address: info.sender.to_string(),
    amount: coins(100, "uatom"),
};

Ok(Response::new()
    .add_message(payout)
    .add_attribute("action", "withdraw"))`,
        caption: "A contract does not send tokens itself; it returns a message asking the chain to do it next.",
      },
      keyPoints: [
        "Contracts communicate by returning messages, not by direct calls.",
        "Messages run after the current function has finished and saved its state.",
        "By default a failing message reverts the whole transaction.",
      ],
    },
    {
      title: "Accounts and contract addresses",
      explain: [
        "Addresses in Cosmos use the bech32 format: a readable prefix, the digit 1, then a string of characters with a built-in checksum. Each chain has its own prefix, such as cosmos or osmo, so you can see which chain an address belongs to.",
        "The same key gives a different-looking address on each chain because of the prefix. Contracts have addresses in the same format. A contract's address is assigned when it is created, not chosen by the developer.",
        "Inside a contract, addresses that come from users arrive as plain text. Always validate them before storing or using them. The validated type is called Addr.",
      ],
      example: {
        lang: "Rust",
        code: `// msg.owner is a String supplied by the user
let owner: Addr = deps.api.addr_validate(&msg.owner)?;
OWNER.save(deps.storage, &owner)?;`,
        caption: "Turning user-supplied text into a checked address before saving it.",
      },
      keyPoints: [
        "Addresses are bech32 strings with a prefix for each chain.",
        "User accounts and contracts share the same address format.",
        "Validate any address received as text before using it.",
      ],
    },
  ],
  "eco-cosmos-mod-2": [
    {
      title: "Entry points: instantiate, execute and query",
      explain: [
        "A CosmWasm contract exposes a few fixed functions called entry points. The chain calls them, and each has a clear role.",
        "Instantiate runs once when the contract is created and sets up its starting state. Execute handles every action that changes state. Query answers read-only questions and cannot change anything.",
        "Each entry point takes a message, which is a Rust type you define and which users send as JSON. Execute messages are usually an enum with one variant per action, and the function matches on it to pick the right handler.",
      ],
      example: {
        lang: "Rust",
        code: `#[cfg_attr(not(feature = "library"), entry_point)]
pub fn execute(
    deps: DepsMut,
    _env: Env,
    info: MessageInfo,
    msg: ExecuteMsg,
) -> Result<Response, ContractError> {
    match msg {
        ExecuteMsg::Increment {} => increment(deps),
        ExecuteMsg::Reset { count } => reset(deps, info, count),
    }
}`,
        caption: "The execute entry point routing each message variant to its own handler function.",
      },
      keyPoints: [
        "instantiate sets up state once, at creation.",
        "execute changes state; query only reads it.",
        "Messages are Rust types that users send as JSON.",
      ],
    },
    {
      title: "Storing data with Item and Map",
      explain: [
        "Each contract has its own key-value storage. Working with raw bytes is error-prone, so most contracts use the cw-storage-plus library, which gives typed helpers.",
        "An Item holds a single value, such as a config or an owner. A Map holds many values under keys, such as a balance per address. You declare them as constants with a short storage key, and the library handles encoding.",
        "Use load when the value must exist and may_load when it might be missing. Values are saved with save. Queries get read-only storage, so they can load but never save.",
      ],
      example: {
        lang: "Rust",
        code: `use cosmwasm_std::{Addr, Uint128};
use cw_storage_plus::{Item, Map};

pub const OWNER: Item<Addr> = Item::new("owner");
pub const BALANCES: Map<&Addr, Uint128> = Map::new("balances");

// inside a handler
let current = BALANCES
    .may_load(deps.storage, &info.sender)?
    .unwrap_or_default();
BALANCES.save(deps.storage, &info.sender, &(current + amount))?;`,
        caption: "Declaring a single-value Item and a keyed Map, then updating one entry in the map.",
      },
      keyPoints: [
        "Item stores one value; Map stores a value per key.",
        "Each needs a unique storage key string.",
        "may_load returns nothing instead of failing when a key is missing.",
      ],
    },
    {
      title: "Submessages and replies",
      explain: [
        "A normal message returned by a contract is fire-and-forget: the contract never sees the result. Sometimes you need the result, for example the address of a contract you just created or whether a transfer worked.",
        "A submessage is a message with a reply attached. You give it an ID and say when you want to hear back: on success, on error or always. After the submessage runs, the chain calls your contract's reply entry point with that ID and the outcome.",
        "With a reply on error, a failed submessage no longer reverts the whole transaction. Only the submessage's own changes are undone, and your reply decides what to do next.",
      ],
      example: {
        lang: "Rust",
        code: `const PAYOUT_REPLY_ID: u64 = 1;

let payout = BankMsg::Send {
    to_address: winner.to_string(),
    amount: coins(500, "uatom"),
};
let sub = SubMsg::reply_on_error(payout, PAYOUT_REPLY_ID);

Ok(Response::new().add_submessage(sub))`,
        caption: "Sending a payment as a submessage so the contract is told if it fails.",
      },
      keyPoints: [
        "A submessage is a message whose result comes back to your contract.",
        "The reply entry point receives the ID and the outcome.",
        "Catching an error in a reply stops it from reverting the whole transaction.",
      ],
    },
    {
      title: "Gas and fees in the chain's own token",
      explain: [
        "Every transaction uses gas, a count of the work done. The sender sets a gas limit and pays a fee, which is roughly the gas limit multiplied by a gas price. If the transaction needs more gas than the limit, it fails and the fee is still spent.",
        "Each Cosmos chain charges fees in its own token. Amounts use the smallest unit, called a denom, which often starts with the letter u for micro. For example, uatom is one millionth of an ATOM.",
        "Inside a contract, tokens are identified by denom too. When a user sends funds with a message, check both the denom and the amount.",
      ],
      example: {
        lang: "Text",
        code: `gas limit   200,000
gas price   0.025 uatom per unit of gas
fee         200,000 x 0.025 = 5,000 uatom = 0.005 ATOM`,
        caption: "How a fee is worked out from a gas limit and a gas price; the numbers are only an illustration.",
      },
      keyPoints: [
        "Fee is about gas limit times gas price.",
        "Each chain takes fees in its own token, written as a denom such as uatom.",
        "Running out of gas fails the transaction but still costs the fee.",
      ],
    },
  ],
  "eco-cosmos-mod-3": [
    {
      title: "Compiling Rust to WebAssembly",
      explain: [
        "A CosmWasm contract is a Rust library compiled for a WebAssembly target instead of your computer's processor. Cargo, Rust's build tool, does this once the target is installed.",
        "A plain release build works for experiments, but the file is large. For real deployments, projects use the CosmWasm optimizer, a Docker image that builds in a fixed environment and shrinks the output. Smaller files cost less to upload, and a fixed environment lets others reproduce the exact same file to verify your source code.",
        "The cosmwasm-check tool confirms that a Wasm file is a valid contract before you upload it.",
      ],
      example: {
        lang: "Bash",
        code: `# one-time setup: add the Wasm target
rustup target add wasm32-unknown-unknown

# build the contract
cargo build --release --lib --target wasm32-unknown-unknown

# check that the result is a valid CosmWasm contract
cosmwasm-check target/wasm32-unknown-unknown/release/counter.wasm`,
        caption: "Building a contract to Wasm with Cargo and validating the output file.",
      },
      keyPoints: [
        "Contracts are Rust libraries compiled to a Wasm target.",
        "The optimizer image produces small, reproducible builds for deployment.",
        "cosmwasm-check validates a Wasm file before upload.",
      ],
    },
    {
      title: "Unit tests with cargo test",
      explain: [
        "Entry points are ordinary Rust functions, so you can test them without any blockchain. The cosmwasm-std library includes mock versions of the things a contract needs: storage, the chain API and block information.",
        "A unit test creates mock dependencies, builds a message, calls an entry point directly and checks the response or the stored state. Tests run with cargo test and finish in milliseconds.",
        "Use unit tests for the logic of a single contract: correct state changes, correct errors for bad input and permission checks. They do not execute the messages your contract returns, so they cannot test interactions between contracts.",
      ],
      example: {
        lang: "Rust",
        code: `use cosmwasm_std::testing::{message_info, mock_dependencies, mock_env};

#[test]
fn instantiate_sets_count() {
    let mut deps = mock_dependencies();
    let creator = deps.api.addr_make("creator");
    let info = message_info(&creator, &[]);

    instantiate(deps.as_mut(), mock_env(), info, InstantiateMsg { count: 5 }).unwrap();

    let raw = query(deps.as_ref(), mock_env(), QueryMsg::GetCount {}).unwrap();
    let res: CountResponse = from_json(&raw).unwrap();
    assert_eq!(res.count, 5);
}`,
        caption: "A unit test that instantiates the contract with mock dependencies and checks a query result.",
      },
      keyPoints: [
        "Entry points can be called directly as Rust functions in tests.",
        "Mock dependencies stand in for storage and chain data.",
        "Unit tests cover one contract's logic, not messages between contracts.",
      ],
    },
    {
      title: "Multi-contract tests with cw-multi-test",
      explain: [
        "Real applications involve several contracts plus token transfers. cw-multi-test is a library that simulates a whole chain in memory so you can test them together, still as fast Rust tests.",
        "You create an App, register your contract code with it and instantiate contracts just as on a real chain. When a contract returns messages or submessages, the App actually delivers them, runs replies and tracks token balances.",
        "This is where you test flows such as deposit then withdraw, one contract creating another, and what happens when a message in the middle fails.",
      ],
      example: {
        lang: "Rust",
        code: `let mut app = App::default();
let owner = app.api().addr_make("owner");

let code = ContractWrapper::new(execute, instantiate, query);
let code_id = app.store_code(Box::new(code));

let addr = app
    .instantiate_contract(code_id, owner.clone(), &InstantiateMsg { count: 0 }, &[], "counter", None)
    .unwrap();

app.execute_contract(owner, addr.clone(), &ExecuteMsg::Increment {}, &[]).unwrap();

let res: CountResponse = app.wrap().query_wasm_smart(addr, &QueryMsg::GetCount {}).unwrap();
assert_eq!(res.count, 1);`,
        caption: "Storing, instantiating, executing and querying a contract inside a simulated chain.",
      },
      keyPoints: [
        "cw-multi-test simulates a chain in memory.",
        "Messages, submessages, replies and balances are really processed.",
        "Use it for flows that involve several contracts or token transfers.",
      ],
    },
    {
      title: "Store code, instantiate and migrate",
      explain: [
        "Deploying a CosmWasm contract takes two transactions. The first stores the Wasm file on the chain. The chain gives it a number called a code ID. No contract exists yet.",
        "The second instantiates a contract from that code ID with an instantiate message. This creates a contract with its own address and storage. You can instantiate the same code many times.",
        "Migrate switches an existing contract to a different code ID while keeping its address and storage. It is only possible if the contract was created with an admin, and the new code must have a migrate entry point.",
      ],
      example: {
        lang: "Bash",
        code: `# 1. upload the code; the result contains a code ID, for example 42
wasmd tx wasm store counter.wasm --from wallet --gas auto --gas-adjustment 1.3

# 2. create a contract from code ID 42
wasmd tx wasm instantiate 42 '{"count":0}' --label "counter" \\
  --admin <admin_address> --from wallet

# 3. later: move the contract to new code with ID 43
wasmd tx wasm migrate <contract_address> 43 '{}' --from wallet`,
        caption: "The three deployment steps with the wasmd command line tool; other chains use the same commands under their own binary name.",
      },
      keyPoints: [
        "Storing code gives a code ID; instantiating gives a contract address.",
        "One code ID can back many contracts.",
        "Migrate changes a contract's code but keeps its address and data.",
      ],
    },
  ],
  "eco-cosmos-mod-4": [
    {
      title: "Checking the sender of a message",
      explain: [
        "Every execute call comes with information about who sent it. The sender field holds the address that called your contract directly. The chain sets it, so it cannot be faked.",
        "Any action that should be restricted, such as changing settings, withdrawing fees or pausing, must compare the sender with an address stored in the contract. Without that check the action is open to everyone.",
        "The same applies to funds. The funds field lists the coins sent with the call. Never accept an amount written in the message itself as proof of payment. Read the funds, and check the denom as well as the amount.",
      ],
      example: {
        lang: "Rust",
        code: `fn set_fee(deps: DepsMut, info: MessageInfo, fee: Uint128) -> Result<Response, ContractError> {
    let owner = OWNER.load(deps.storage)?;
    if info.sender != owner {
        return Err(ContractError::Unauthorized {});
    }
    FEE.save(deps.storage, &fee)?;
    Ok(Response::new().add_attribute("action", "set_fee"))
}`,
        caption: "A handler that rejects the call unless the sender is the stored owner.",
      },
      keyPoints: [
        "info.sender is the direct caller and is set by the chain.",
        "Compare it with a stored address in every restricted handler.",
        "Trust info.funds, not amounts claimed inside the message.",
      ],
    },
    {
      title: "Handling errors in replies",
      explain: [
        "When you catch a submessage error in a reply, the transaction carries on. The submessage's changes are undone, but everything your contract saved before sending it is kept.",
        "This is a common source of bugs. Suppose a handler marks a prize as paid and then sends the payment as a submessage. If the payment fails and the reply just returns Ok, the prize is recorded as paid although no tokens moved.",
        "In the reply, check which ID it is for and whether it succeeded. On failure, either restore your state to match reality or return an error to revert everything. Never ignore an ID you do not recognize.",
      ],
      example: {
        lang: "Rust",
        code: `#[cfg_attr(not(feature = "library"), entry_point)]
pub fn reply(deps: DepsMut, _env: Env, msg: Reply) -> Result<Response, ContractError> {
    match (msg.id, msg.result) {
        (PAYOUT_REPLY_ID, SubMsgResult::Err(_)) => {
            // payment failed: mark the prize as unpaid again
            PRIZE_PAID.save(deps.storage, &false)?;
            Ok(Response::new().add_attribute("payout", "failed"))
        }
        (PAYOUT_REPLY_ID, SubMsgResult::Ok(_)) => Ok(Response::new()),
        (id, _) => Err(ContractError::UnknownReplyId { id }),
    }
}`,
        caption: "A reply handler that undoes the contract's own bookkeeping when the payout submessage failed.",
      },
      keyPoints: [
        "State saved before a failed submessage is not undone if you catch the error.",
        "On failure, restore your state or return an error.",
        "Reject reply IDs you do not expect.",
      ],
    },
    {
      title: "Validating IBC channels",
      explain: [
        "IBC connects chains through channels. A channel is a link between a contract or module on one chain and one on another. Packets, the messages of IBC, travel along it.",
        "Anyone can try to open a channel to your contract from any chain. If your contract treats every incoming packet as trusted, an attacker can set up their own chain, connect to you and send packets claiming anything.",
        "When a channel opens, check its ordering and version. When a packet arrives, check that it came over a channel you have approved. Tokens from different channels are different assets, even if they share a name.",
      ],
      example: {
        lang: "Rust",
        code: `#[cfg_attr(not(feature = "library"), entry_point)]
pub fn ibc_packet_receive(
    deps: DepsMut,
    _env: Env,
    msg: IbcPacketReceiveMsg,
) -> Result<IbcReceiveResponse, ContractError> {
    let channel = msg.packet.dest.channel_id.clone();
    if !ALLOWED_CHANNELS.has(deps.storage, &channel) {
        return Err(ContractError::UnknownChannel { channel });
    }
    handle_packet(deps, msg.packet)
}`,
        caption: "Rejecting any packet that did not arrive over a channel the contract has approved.",
      },
      keyPoints: [
        "Anyone can open an IBC channel to a contract.",
        "Only act on packets from channels you have explicitly allowed.",
        "The same token arriving over different channels is not the same asset.",
      ],
    },
    {
      title: "Who can migrate a contract",
      explain: [
        "When a contract is instantiated, an admin address can be set. That admin, and only that admin, may migrate the contract to new code. If no admin is set, the contract can never be migrated.",
        "Migration replaces all the logic while keeping the storage and the funds. So the admin can do anything: change the rules, or move every token out. A contract is only as safe as its admin key.",
        "Before trusting a contract, look up its admin. For your own contracts, make the admin a multisig or a governance contract instead of one personal key, or remove the admin once the code is final.",
      ],
      example: {
        lang: "Bash",
        code: `# see who the admin is (the admin field is empty if there is none)
wasmd query wasm contract <contract_address>

# hand admin rights to a multisig
wasmd tx wasm set-contract-admin <contract_address> <multisig_address> --from wallet

# or give up the ability to migrate for good
wasmd tx wasm clear-contract-admin <contract_address> --from wallet`,
        caption: "Checking a contract's admin and either transferring or removing the right to migrate.",
      },
      keyPoints: [
        "Only the contract's admin can migrate it; no admin means no migration.",
        "The admin can replace all logic and so controls all funds.",
        "Use a multisig or governance as admin, or clear it when the code is final.",
      ],
    },
  ],
};
