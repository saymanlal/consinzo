# Owner-Only Fee Setting for a Tipping App

A tipping app on Base lets fans send small amounts of ETH to creators. The app keeps a small fee from each tip. Somebody has to be able to change that fee, but it must not be just anybody. In this challenge you write the settings contract that stores the fee, lets only the owner change it, and never lets the fee go above 5%.

## What you will build

A contract called `TipFeeConfig`. It remembers who deployed it (the owner), stores the current fee, refuses changes from anyone else, refuses fees that are too high, and works out the fee for any tip amount.

## What you need to know

- **Smart contract**: a small program that lives on the blockchain and keeps its own data.
- **Base**: a layer 2 network built on Ethereum. It runs the same Solidity contracts, with lower fees.
- **Constructor**: code that runs once, when the contract is deployed.
- **`msg.sender`**: the address that is calling the contract right now.
- **Owner**: the address allowed to run admin actions. Here it is whoever deployed the contract.
- **Basis point (bps)**: one hundredth of a percent. 100 bps = 1%, 500 bps = 5%, 10000 bps = 100%.
- **Custom error**: a named reason for failure, such as `NotOwner()`, used with `revert NotOwner();`.
- **Revert**: cancel the call. Every change the call made is undone.

## Your task

1. Open `src/TipFeeConfig.sol`.
2. In the constructor, save the deployer's address in `owner`.
3. In `setFeeBps`, revert with `NotOwner()` if the caller is not the owner.
4. In `setFeeBps`, revert with `FeeTooHigh()` if the new fee is above 500. Otherwise store it in `feeBps`.
5. Make `feeFor(amount)` return `amount * feeBps / 10000`.
6. Run the tests in `test/TipFeeConfig.t.sol`.

## Example

- The owner calls `setFeeBps(250)`. The fee is now 2.5%.
- `feeFor(1 ether)` returns `0.025 ether`.
- A stranger calls `setFeeBps(0)`. It fails with `NotOwner()` and the fee stays at 250.
- The owner calls `setFeeBps(501)`. It fails with `FeeTooHigh()`.

## Rules

- Only the owner may change the fee.
- The fee may be anything from 0 to 500 basis points. Exactly 500 is allowed.
- Check the caller before checking the value. A stranger always gets `NotOwner()`, even with a fee that is too high.
- The fee starts at 0.

## For coders

```solidity
address public owner;
uint256 public feeBps;

error NotOwner();
error FeeTooHigh();

constructor();                                         // owner = msg.sender
function setFeeBps(uint256 newFeeBps) external;        // owner only, newFeeBps <= 500
function feeFor(uint256 amount) external view returns (uint256); // amount * feeBps / 10000
```

- Integer division rounds down: with a 250 bps fee, `feeFor(399)` is `9`, not `9.975`.
- Multiply before dividing, or small fees become zero.
- Use `msg.sender`, never `tx.origin`, for the owner check.
- `MAX_FEE_BPS` and `BPS_DENOMINATOR` are already declared for you.
