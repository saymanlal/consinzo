# Token Info Card: Name, Symbol, Decimals and Owner

Every token on BNB Smart Chain has an info card. Wallets and explorers read it to show the token's name, its short ticker, how many decimal places it uses, how many tokens exist and who owns the token contract. In this challenge you build that info card. Nobody sends tokens here. You only make the details readable.

## What you will build

A contract called `TokenInfo`. When it is created it receives a name, a symbol and a total supply. It then answers five questions: what is your name, your symbol, your decimals, your total supply, and who is your owner.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It matches Ethereum's ERC-20 and adds `getOwner()`.
- **Constructor**: code that runs once, when the contract is deployed.
- **Deployer**: the account that sent the deployment. It becomes the owner here.
- **`msg.sender`**: the account calling right now. In the constructor that is the deployer.
- **State variable**: a value the contract keeps saved on the blockchain.
- **View function**: a function that only reads data and never changes it.
- **Decimals**: how many decimal places the token uses. With 18, the number 1000000000000000000 means 1 token.

## Your task

1. Open `src/TokenInfo.sol`.
2. In the constructor, save the deployer in `_owner`.
3. Make `name()` return the saved name.
4. Make `symbol()` return the saved symbol.
5. Make `decimals()` return 18.
6. Make `totalSupply()` return the saved total supply.
7. Make `getOwner()` return the saved owner.

## Example

Alice deploys `new TokenInfo("Arcade Gold", "AGLD", 1000000)`.

| Call | Who calls | Returns |
| --- | --- | --- |
| `name()` | anyone | `"Arcade Gold"` |
| `symbol()` | anyone | `"AGLD"` |
| `decimals()` | anyone | `18` |
| `totalSupply()` | anyone | `1000000` |
| `getOwner()` | Bob | Alice's address |

## Rules

- `decimals()` always returns 18.
- `getOwner()` returns the deployer, no matter who asks.
- Do not rename functions or change their parameters.
- No transfer functions are needed.

## For coders

```solidity
constructor(string memory name_, string memory symbol_, uint256 totalSupply_)
function name() external view returns (string memory)
function symbol() external view returns (string memory)
function decimals() external pure returns (uint8)
function totalSupply() external view returns (uint256)
function getOwner() external view returns (address)
```

- `decimals()` must be `uint8`, as BEP-20 requires.
- Save `msg.sender` in the constructor. Returning `msg.sender` from `getOwner()` is wrong.
- A total supply of 0 and an empty name are allowed. Return them as given.
- The tests deploy from different accounts and call `getOwner()` from a third account.
