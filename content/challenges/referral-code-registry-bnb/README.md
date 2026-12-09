# Referral Registry: Who Invited Whom

Many games and exchanges on BNB Chain reward people for inviting friends. To do that fairly, the app needs a record that says "Bob was invited by Alice". In this challenge you write that record as a smart contract. Each person can name the friend who invited them exactly one time, and the contract keeps a count of how many people each friend has invited.

## What you will build

A contract called `ReferralRegistry` with one function, `setReferrer`. A user calls it with the address of the person who invited them. The contract saves that choice forever and adds one to the inviter's count.

## What you need to know

- **Address**: the public ID of a wallet or contract, like an account number.
- **Referrer**: the person who invited you.
- **`msg.sender`**: the address that is calling the function right now.
- **Mapping**: a lookup table from a key to a value. Keys never written return a default value (zero).
- **Zero address**: `address(0)`, an address nobody owns. It is the default value in a mapping of addresses.
- **Revert**: cancel the whole call and undo every change it made.
- **Custom error**: a named reason for a revert, such as `AlreadySet()`.
- **Event**: a log entry that apps outside the blockchain can read to see what happened.

## Your task

1. Open `src/ReferralRegistry.sol` and find `setReferrer`.
2. Revert with `ZeroAddress()` if the referrer is the zero address.
3. Revert with `SelfReferral()` if users try to name themselves.
4. Revert with `AlreadySet()` if the caller already has a referrer.
5. Save the referrer in `referrerOf[msg.sender]`.
6. Add one to `referralCount[referrer]`.
7. Emit `ReferrerSet(msg.sender, referrer)`.

## Example

- Bob calls `setReferrer(alice)`. Now `referrerOf(bob)` is Alice and `referralCount(alice)` is 1.
- Carol calls `setReferrer(alice)`. Now `referralCount(alice)` is 2.
- Bob calls `setReferrer(carol)`. This fails with `AlreadySet()`. Nothing changes.
- Alice calls `setReferrer(alice)`. This fails with `SelfReferral()`.

## Rules

- A user can set a referrer only once. There is no way to change it.
- Nobody can set a referrer on behalf of someone else.
- A failed call must leave every count unchanged.
- Do not change the error names, event, or public variables. The tests use them.

## For coders

```solidity
error SelfReferral();
error ZeroAddress();
error AlreadySet();
event ReferrerSet(address indexed user, address indexed referrer);

mapping(address => address) public referrerOf;
mapping(address => uint256) public referralCount;

function setReferrer(address referrer) external;
function hasReferrer(address user) external view returns (bool); // already implemented
```

- Check order: `ZeroAddress`, then `SelfReferral`, then `AlreadySet`.
- "Already set" means `referrerOf[msg.sender] != address(0)`. This works because the zero address can never be stored.
- A user who has a referrer can still be a referrer for others. Chains like Alice -> Bob -> Carol are allowed.
- Follow checks, then storage writes, then the event.
