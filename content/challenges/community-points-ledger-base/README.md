# A Simple Points Balance Ledger

Many apps on Base reward their users with points: for joining, for posting, for inviting friends. Behind every points programme is a ledger, a list of who owns how many points. In this challenge you build that ledger as a smart contract. One account hands out points, and anyone who has points can pass them on.

## What you will build

A contract called `CommunityPoints`. It keeps a balance for every address, lets the issuer award new points, lets members transfer points to each other, and keeps a correct total of all points that exist.

## What you need to know

- **Address**: the account number of a wallet or contract on the blockchain.
- **Mapping**: a lookup table. `balanceOf[alice]` gives Alice's balance, and is 0 for anyone never seen before.
- **Issuer**: the one address allowed to create new points. Here it is whoever deployed the contract.
- **Total supply**: the sum of every balance. Here it is called `totalPoints`.
- **Zero address**: `address(0)`, an address nobody controls. Points sent there are lost forever.
- **Revert**: cancel the call. Every change the call made is undone.

## Your task

1. Open `src/CommunityPoints.sol`. The issuer is already recorded in the constructor.
2. In `award`, revert with `NotIssuer()` unless the caller is the issuer.
3. In `award`, revert with `ZeroAddress()` if `to` is the zero address. Otherwise add `amount` to the receiver and to `totalPoints`.
4. In `transfer`, revert with `ZeroAddress()` if `to` is the zero address.
5. In `transfer`, revert with `InsufficientPoints()` if the caller has fewer than `amount` points.
6. Move the points: take them from the caller and give them to `to`.
7. Run the tests in `test/CommunityPoints.t.sol`.

## Example

- The issuer awards Alice 100 points. Alice has 100. `totalPoints` is 100.
- Alice transfers 30 points to Bob. Alice has 70, Bob has 30. `totalPoints` is still 100.
- Bob tries to transfer 31 points. It fails with `InsufficientPoints()` and nothing changes.

## Rules

- Only the issuer can create points, and only `award` changes `totalPoints`.
- A transfer never creates or destroys points.
- You cannot send more points than you own.
- Points can never be sent to the zero address, by `award` or by `transfer`.
- Sending points to yourself is allowed and leaves your balance as it was.

## For coders

```solidity
address public issuer;
uint256 public totalPoints;
mapping(address => uint256) public balanceOf;

error NotIssuer();
error ZeroAddress();
error InsufficientPoints();

function award(address to, uint256 amount) external;     // issuer only
function transfer(address to, uint256 amount) external;  // moves points from msg.sender
```

- Check order in `award`: `NotIssuer`, then `ZeroAddress`.
- Check order in `transfer`: `ZeroAddress`, then `InsufficientPoints`.
- A zero-amount transfer is allowed and changes nothing.
- Invariant: the sum of all balances always equals `totalPoints`.
- Read the sender's balance, compare it, then write the debit and the credit as separate storage updates so a self-transfer is safe.
