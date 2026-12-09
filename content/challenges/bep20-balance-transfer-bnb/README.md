# Simple BEP-20 Balances and Transfer

A token on BNB Smart Chain is just a smart contract that keeps a list of who owns how much. Game coins, reward points and stablecoins all work this way. In this challenge you write that list and the button that moves coins from one wallet to another. When you are done, you have built the core of a real BEP-20 token.

## What you will build

A token contract called `SimpleBEP20` with three parts:

- A constructor that gives every coin to the person who deploys the contract.
- `balanceOf`, which tells anyone how many coins a wallet holds.
- `transfer`, which moves coins from the caller to someone else, with clear errors when something is wrong.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It is the same as Ethereum's ERC-20.
- **Wallet address**: the public identifier of an account, such as `0xA11CE...`.
- **Total supply**: the total number of coins that exist.
- **Mapping**: a lookup table. Here it maps each address to its balance. Unknown addresses read as 0.
- **Constructor**: code that runs once, when the contract is deployed.
- **`msg.sender`**: the address that called the current function.
- **Revert**: stop the call and undo every change it made.
- **Custom error**: a named reason for a revert, such as `ZeroAddress()`. It can carry values.
- **Event**: a log entry that wallets and explorers such as BscScan read to show history.
- **`address(0)`**: the all-zero address. Nobody controls it, so coins sent there are lost.

## Your task

Open `src/SimpleBEP20.sol` and fill in every `TODO`.

1. In the constructor, give the whole `initialSupply` to `msg.sender`.
2. In the constructor, emit `Transfer(address(0), msg.sender, initialSupply)`. This is how a mint is shown.
3. Make `balanceOf(account)` return the stored balance of `account`.
4. In `transfer`, revert with `ZeroAddress()` if `to` is `address(0)`.
5. In `transfer`, revert with `InsufficientBalance(available, amount)` if the caller holds less than `amount`.
6. Move `amount` from the caller to `to`.
7. Emit `Transfer(msg.sender, to, amount)` and return `true`.

## Example

```text
deploy SimpleBEP20(1000)     by ALICE  -> ALICE holds 1000
transfer(BOB, 250)           by ALICE  -> true, ALICE 750, BOB 250
transfer(BOB, 5000)          by ALICE  -> reverts InsufficientBalance(750, 5000)
transfer(address(0), 1)      by ALICE  -> reverts ZeroAddress()
totalSupply()                          -> 1000, always
```

## Rules

- Do not rename the contract, functions, events or errors. The tests use these names.
- Do not change `totalSupply` after the constructor. Transfers only move coins.
- Run both checks before you change any balance.
- Transferring 0 coins, or sending coins to yourself, must succeed.

## For coders

Signatures:

```solidity
constructor(uint256 initialSupply)
function balanceOf(address account) external view returns (uint256)
function transfer(address to, uint256 amount) external returns (bool)

event Transfer(address indexed from, address indexed to, uint256 value);
error ZeroAddress();
error InsufficientBalance(uint256 available, uint256 needed);
```

Edge cases:

- `InsufficientBalance` carries the sender's balance before the call and the requested amount, in that order.
- Self-transfer (`to == msg.sender`) must leave the balance unchanged. Update storage in two steps (subtract, then add) instead of writing back two cached values.
- After the balance check you may use `unchecked` for the subtraction. The addition to `to` can never overflow because the sum of all balances equals `totalSupply`.
- The test runner does not capture logs, so events are not graded automatically. Emit them anyway: wallets and BscScan depend on them.
