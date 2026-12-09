# Store a Profile Status Onchain

Social apps let you post a short status like "building on Base today". Here you will build that feature as a smart contract. Each wallet gets exactly one status line. Anyone can read it, but only the wallet owner can change it.

## What you will build

A contract called `ProfileStatus` with two functions: one to save your status and one to read anyone's status.

## What you need to know

- **Smart contract**: a small program that lives on a blockchain and keeps its data there.
- **Wallet address**: the public ID of an account, like `0x1234...`.
- **`msg.sender`**: the address of whoever called the function right now.
- **Mapping**: a lookup table. You give it a key (an address) and it gives back a value (a string).
- **View function**: a function that only reads data and changes nothing.

## Your task

1. Open `src/ProfileStatus.sol`.
2. In `setStatus`, save `newStatus` for the caller.
3. In `statusOf`, return the saved status for the given address.
4. Run the tests until they all pass.

## Example

- Alice calls `setStatus("gm from Base")`.
- Anyone calls `statusOf(alice)` and gets `"gm from Base"`.
- Bob has never set a status, so `statusOf(bob)` returns `""`.
- Alice calls `setStatus("shipping")`. Her status changes. Bob's does not.

## Rules

- A wallet can only change its own status.
- A new status replaces the old one for that wallet only.
- A wallet that never set a status reads as an empty string.

## For coders

```solidity
mapping(address => string) private statuses;
function setStatus(string calldata newStatus) external;
function statusOf(address user) external view returns (string memory);
```

- Key the mapping by `msg.sender`, never by a user-supplied address.
- An empty string is a valid status: it clears the line.
- Strings longer than 31 bytes must round-trip exactly.
