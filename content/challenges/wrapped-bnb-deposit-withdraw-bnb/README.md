# Wrapped BNB: Deposit and Withdraw

BNB is the coin that pays for everything on BNB Smart Chain. But exchanges and pools are built for tokens, and plain BNB is not a token. The fix is a small contract called WBNB. You put BNB in and get the same amount of "wrapped" BNB, a token balance. Later you hand the wrapped balance back and get your BNB out. In this challenge you build that contract.

## What you will build

A contract called `WBNB` that:

- Takes BNB in through `deposit()` or a plain transfer, and records your balance.
- Gives BNB back through `withdraw(amount)`.
- Reports a `totalSupply()` that always matches the BNB it holds.

## What you need to know

- **BNB**: the native coin of BNB Smart Chain. It pays transaction fees.
- **Wrapped token**: a token that is backed one-to-one by another coin held in a contract.
- **Wei**: the smallest unit of BNB. 1 BNB is 10^18 wei. Solidity's `1 ether` means 10^18 wei.
- **`payable`**: a function marked `payable` can receive BNB.
- **`msg.value`**: how much BNB was sent with the call.
- **`receive()`**: a special function that runs when someone sends BNB without calling a function.
- **Low-level call**: `payable(to).call{value: amount}("")` sends BNB and returns `true` or `false`.
- **Re-entrancy**: an attack where the receiver of BNB calls back into your contract before your function has finished.
- **Event**: a log entry that wallets and explorers read to show history.

## Your task

Open `src/WBNB.sol` and fill in every `TODO`.

1. In `deposit()`, add `msg.value` to the caller's balance.
2. In `deposit()`, emit `Deposit(msg.sender, msg.value)`.
3. In `receive()`, call `deposit()` so plain transfers are credited the same way.
4. In `withdraw(amount)`, revert with `InsufficientBalance(available, amount)` if the caller holds less than `amount`.
5. Reduce the caller's balance. Do this before sending any BNB.
6. Send `amount` BNB to the caller with a low-level call. If it returns `false`, revert with `BNBTransferFailed()`.
7. Emit `Withdrawal(msg.sender, amount)`.
8. Make `totalSupply()` return the BNB this contract holds.

## Example

```text
deposit()            by ALICE with 2 BNB -> balanceOf(ALICE) = 2
send 1 BNB to WBNB   by BOB              -> balanceOf(BOB)   = 1
totalSupply()                            -> 3
withdraw(0.5)        by ALICE            -> ALICE gets 0.5 BNB, balanceOf(ALICE) = 1.5
withdraw(5)          by BOB              -> reverts InsufficientBalance(1, 5)
totalSupply()                            -> 2.5
```

## Rules

- Do not rename the contract, functions, events or errors.
- Reduce the balance before the BNB leaves the contract.
- Always check whether the BNB transfer succeeded.
- Do not keep a separate supply counter. The supply is the BNB held.

## For coders

Signatures:

```solidity
receive() external payable
function deposit() public payable
function withdraw(uint256 amount) external
function totalSupply() external view returns (uint256)

mapping(address => uint256) public balanceOf;
event Deposit(address indexed account, uint256 amount);
event Withdrawal(address indexed account, uint256 amount);
error InsufficientBalance(uint256 available, uint256 needed);
error BNBTransferFailed();
```

Edge cases:

- `deposit` must be `public` (not `external`) so `receive()` can call it internally.
- Follow checks-effects-interactions in `withdraw`. The hidden tests use a receiver that tries to withdraw again from inside its `receive()`. With the balance already reduced, that second call must fail.
- Prefer `call` over `transfer`/`send`. Those forward only 2300 gas, which breaks smart-contract wallets.
- If the recipient rejects BNB, revert with `BNBTransferFailed()`. The revert also restores the balance you reduced.
- `totalSupply()` returns `address(this).balance`. Note that BNB can be forced into a contract without calling it (for example by `selfdestruct`), so the supply can exceed the sum of balances, but never fall below it.
- The test runner does not capture logs, so events are not graded automatically. Emit them anyway.
