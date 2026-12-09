# Check Which Network You Are On

The same contract code can run on many networks. Base has a real-money network called mainnet and a free practice network called Base Sepolia. An app often needs to know which one it is on, for example to show a "testnet" banner. Every network has a number that identifies it, called the chain id. In this challenge you read that number and turn it into a friendly name.

## What you will build

A contract called `NetworkCheck` that reports the current chain id and says whether it is Base mainnet, Base Sepolia, or unknown.

## What you need to know

- **Network**: one running copy of a blockchain. Base mainnet and Base Sepolia are two different networks.
- **Testnet**: a practice network where coins have no real value.
- **Chain id**: the number that identifies a network. Base mainnet is `8453`. Base Sepolia is `84532`.
- **`block.chainid`**: a built-in value that holds the chain id of the network the contract is running on.
- **Pure function**: a function that only uses its inputs. It reads nothing from the blockchain.

## Your task

1. Open `src/NetworkCheck.sol`.
2. Fill in the three helpers that take a chain id as input: `isBaseMainnetFor`, `isBaseSepoliaFor` and `networkNameFor`.
3. Fill in `currentChainId` so it returns `block.chainid`.
4. Make `isBaseMainnet`, `isBaseSepolia` and `networkName` call the helpers with the current chain id.
5. Run the tests until they all pass.

## Example

- `networkNameFor(8453)` returns `"base"`.
- `networkNameFor(84532)` returns `"base-sepolia"`.
- `networkNameFor(1)` returns `"unknown"` (that is Ethereum mainnet).
- On a local test chain with id `31337`, `networkName()` returns `"unknown"`.

## Rules

- `8453` is the only id that counts as Base mainnet.
- `84532` is the only id that counts as Base Sepolia.
- Every other id is `"unknown"`.

## For coders

```solidity
uint256 public constant BASE_MAINNET = 8453;
uint256 public constant BASE_SEPOLIA = 84532;
function currentChainId() external view returns (uint256);
function isBaseMainnet() external view returns (bool);
function isBaseSepolia() external view returns (bool);
function networkName() external view returns (string memory);
function isBaseMainnetFor(uint256 id) public pure returns (bool);
function isBaseSepoliaFor(uint256 id) public pure returns (bool);
function networkNameFor(uint256 id) public pure returns (string memory);
```

- The grader runs on a fixed local chain, so the `...For` helpers are how your logic for 8453 and 84532 is checked. The live functions must agree with the helpers for `block.chainid`.
- `84531` was the id of the retired Base Goerli testnet. It must return `"unknown"`.
