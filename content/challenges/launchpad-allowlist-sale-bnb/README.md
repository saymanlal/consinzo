# Launchpad Sale with an Allowlist and Wallet Cap

New projects on BNB Chain often sell their token early through a "launchpad". Only approved wallets may join, the sale runs for a set time, and nobody may buy too much. In this challenge you write that sale. Buyers pay in BNB, the contract records how many tokens each buyer has earned, and the project owner collects the BNB when the sale is over.

## What you will build

A contract called `AllowlistSale`. The owner picks which wallets may buy. Approved buyers send BNB to `buy()` while the sale is open. The contract credits them tokens at a fixed price. After the sale ends, the owner calls `withdrawProceeds()` to receive all the BNB.

## What you need to know

- **BNB**: the native coin of BNB Chain, used to pay fees. Amounts are counted in wei (1 BNB = 10^18 wei).
- **Allowlist**: a list of wallets that are allowed to take part.
- **Owner**: the address that deployed the contract. Only it can do admin actions.
- **Payable function**: a function that can receive BNB along with the call.
- **`msg.value`**: how much BNB (in wei) was sent with the current call.
- **`block.timestamp`**: the current time on the chain, in seconds.
- **Wallet cap**: the most BNB one wallet may spend in total (`maxPerWallet`).
- **Hard cap**: the most BNB the whole sale may raise (`hardCap`).
- **Proceeds**: the BNB collected by the sale.

## Your task

1. In `setAllowlisted`, let only the owner add or remove wallets. Emit `AllowlistUpdated` for each one.
2. In `buy`, reject callers who are not on the allowlist.
3. Reject buys before `startTime` or from `endTime` onwards.
4. Reject a buy that sends no BNB.
5. Reject a buy that takes the buyer past the wallet cap, or the sale past the hard cap.
6. Record the BNB in `contributed` and `totalRaised`, add `msg.value * tokensPerBnb` to `purchased`, and emit `Purchased`.
7. In `withdrawProceeds`, let only the owner withdraw, only once the sale has ended, and send the whole balance.

## Example

The sale has a price of 1,000 tokens per BNB, a wallet cap of 2 BNB and a hard cap of 5 BNB.

- Alice buys 0.25 BNB, then 0.75 BNB. She now has 1,000 tokens.
- Alice tries to buy 1.5 BNB more. That would make 2.5 BNB, over her 2 BNB cap, so it fails.
- After 4.5 BNB is raised, Bob tries to buy 1 BNB. That would make 5.5 BNB, over the hard cap, so it fails.
- The sale ends. The owner calls `withdrawProceeds()` and receives every BNB in the contract.

## Rules

- The sale is open when `startTime <= block.timestamp < endTime`.
- Every check must happen before any storage change.
- Use the custom errors already declared in the starter file.
- Do not change the constructor, public variables, or event names.

## For coders

```solidity
constructor(uint256 startTime_, uint256 endTime_, uint256 tokensPerBnb_, uint256 maxPerWallet_, uint256 hardCap_);

function setAllowlisted(address[] calldata users, bool allowed) external; // onlyOwner
function buy() external payable;
function withdrawProceeds() external;                                    // onlyOwner

mapping(address => bool) public isAllowlisted;
mapping(address => uint256) public contributed; // wei
mapping(address => uint256) public purchased;   // token units (18 decimals)
uint256 public totalRaised;                      // wei
```

- Revert order in `buy`: `NotAllowlisted`, `SaleNotActive`, `ZeroContribution`, `WalletCapExceeded`, `HardCapExceeded`.
- Reaching a cap exactly is allowed. Only going over it reverts.
- `withdrawProceeds` reverts with `NotOwner` for other callers and `SaleNotEnded` while `block.timestamp < endTime`.
- Send BNB with `(bool ok, ) = payable(owner).call{value: amount}("");` and revert with `TransferFailed` if `ok` is false.
- Removing a wallet from the allowlist stops future buys but keeps what it already bought.
