# Shop Price Tag Only the Owner Can Change

Imagine a small online shop that sells one item for BNB, the coin of BNB Smart Chain. The price lives in a smart contract so buyers can always check it. But if anyone could change that price, a stranger could set it to almost nothing. In this challenge you make sure only the shop owner can change the price, and that the price can never be zero.

## What you will build

A contract called `ShopPrice`. The person who deploys it becomes the owner and sets a starting price. Later, the owner can change the price. Everyone else is refused.

## What you need to know

- **Owner**: the account allowed to manage the contract. Here it is the deployer.
- **`msg.sender`**: the address that sent the current call.
- **Wei**: the smallest unit of BNB. 1 BNB is 1000000000000000000 wei.
- **Revert**: cancel the call. All changes are undone and the caller sees an error.
- **Custom error**: a named error, like `NotOwner()`. It tells the caller exactly what went wrong.
- **View function**: a function that only reads data and never changes it.

## Your task

1. Open `src/ShopPrice.sol`. The constructor already saves the owner and the starting price.
2. In `setPrice`, revert with `NotOwner()` if the caller is not the owner.
3. Next, revert with `ZeroPrice()` if `newPrice` is 0.
4. Otherwise, save `newPrice` in `priceWei`.
5. Check that `getPrice()` returns `priceWei`.

## Example

Alice deploys `new ShopPrice(0.05 ether)`.

| Call | Who calls | Result | getPrice() after |
| --- | --- | --- | --- |
| `setPrice(0.08 ether)` | Alice | success | 0.08 ether |
| `setPrice(0.01 ether)` | Bob | reverts `NotOwner()` | 0.08 ether |
| `setPrice(0)` | Alice | reverts `ZeroPrice()` | 0.08 ether |

## Rules

- Only the owner may change the price.
- A price of 0 is never accepted.
- A refused call must not change the price.
- Keep the error names, function names and public variables as they are.

## For coders

```solidity
error NotOwner();
error ZeroPrice();
address public owner;
uint256 public priceWei;
constructor(uint256 initialPriceWei)
function setPrice(uint256 newPrice) external
function getPrice() external view returns (uint256)
```

- Use `revert NotOwner();` and `revert ZeroPrice();`. A plain `require` with a string fails the tests.
- Check the owner first. A stranger calling `setPrice(0)` gets `NotOwner()`.
- Compare against `msg.sender`, not `tx.origin`.
- You may write an `onlyOwner` modifier if you like.
