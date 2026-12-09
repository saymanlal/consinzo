# Follow and Unfollow Accounts

Every social app has a follow button. On Base, apps can keep that follow list onchain, so it belongs to the users and any app can read it. In this challenge you build that list. Wallets can follow and unfollow each other, and each account shows how many followers it has.

## What you will build

A contract called `FollowGraph` with a `follow` function, an `unfollow` function, and a follower count for every account.

## What you need to know

- **Wallet address**: the public ID of an account, like `0x1234...`.
- **`msg.sender`**: the address that called the function. Here it is the person pressing "follow".
- **Mapping**: a lookup table from a key to a value.
- **Nested mapping**: a lookup table inside a lookup table. It takes two keys and gives one answer.
- **`bool`**: a value that is either `true` or `false`.

## Your task

1. Open `src/FollowGraph.sol`.
2. In `follow(account)`, mark that the caller follows `account`. Add one to `followerCount[account]`, but only if the caller was not already following.
3. In `unfollow(account)`, mark that the caller no longer follows `account`. Subtract one from `followerCount[account]`, but only if the caller was following.
4. Run the tests until they all pass.

## Example

- Alice follows Carol. `isFollowing(alice, carol)` is `true` and Carol has 1 follower.
- Alice presses follow on Carol again. Carol still has 1 follower.
- Bob follows Carol. Carol has 2 followers.
- Alice unfollows Carol. Carol has 1 follower.
- Alice unfollows Carol again. Nothing changes.

## Rules

- You can only change your own follows.
- Following twice counts once.
- Unfollowing someone you do not follow does nothing and does not fail.

## For coders

```solidity
mapping(address => mapping(address => bool)) public isFollowing; // [follower][account]
mapping(address => uint256) public followerCount;
function follow(address account) external;
function unfollow(address account) external;
```

- Both functions are idempotent: repeating them leaves state unchanged.
- An unguarded `followerCount[account]--` on 0 reverts in Solidity 0.8 (checked arithmetic). The guard avoids that.
