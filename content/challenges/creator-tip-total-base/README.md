# Receive Tips and Track the Total

Creators on Base often share a link where fans can send a small tip. Fees on Base are low, so even tiny tips make sense. In this challenge you build the tip jar behind that link. It accepts ETH, keeps a running total, and remembers how much each fan has sent.

## What you will build

A contract called `TipTotal` that receives tips, counts them, and reports how much ETH it holds.

## What you need to know

- **ETH**: the coin used to pay on Base. Amounts are counted in **wei**, the smallest unit (1 ETH = 10^18 wei).
- **`payable`**: a label on a function that lets it receive ETH. Without it, sending ETH fails.
- **`msg.value`**: how much ETH (in wei) came with the current call.
- **`msg.sender`**: the address that made the current call.
- **`address(this).balance`**: how much ETH the contract itself holds.

## Your task

1. Open `src/TipTotal.sol`.
2. In `tip()`, add `msg.value` to `totalTips`.
3. Also in `tip()`, add `msg.value` to `tippedBy[msg.sender]`.
4. In `balance()`, return the ETH held by the contract.
5. Run the tests until they all pass.

## Example

- At the start, `totalTips` is 0.
- Alice tips 1 ETH. Then Bob tips 0.5 ETH. Then Alice tips 2 ETH.
- `totalTips` is 3.5 ETH.
- `tippedBy(alice)` is 3 ETH and `tippedBy(bob)` is 0.5 ETH.
- `balance()` is 3.5 ETH.

## Rules

- Every tip adds to the total. Nothing is ever replaced.
- Each tipper has their own running total.
- `balance()` must report the real ETH held, not a copy kept in a variable.

## For coders

```solidity
uint256 public totalTips;
mapping(address => uint256) public tippedBy;
function tip() external payable;
function balance() external view returns (uint256);
```

- A tip of 0 wei is allowed and changes nothing.
- `balance()` returns `address(this).balance`.
- Withdrawing tips is out of scope for this challenge.
