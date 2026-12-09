# Publish a Post and Emit an Event

Transactions on Base are cheap, so a social app can put each post onchain. Saving lots of text inside a contract is still costly, though. A common trick is to announce the post in an event instead. Apps then read the posts from the event history. In this challenge you build that feed.

## What you will build

A contract called `PostFeed` with a `publish` function. Each post gets a number, the author is recorded, and an event announces the post.

## What you need to know

- **Transaction**: a request you sign to change something onchain, like publishing a post.
- **Event**: a message a contract writes into the transaction's record. Apps can read it, but other contracts cannot.
- **Event log**: the list of events a transaction produced. Apps search it to build a feed.
- **`indexed`**: a label on an event field that lets apps filter by it, for example "all posts by Alice".
- **`emit`**: the keyword that fires an event.
- **`msg.sender`**: the address that called the function, which here is the post's author.

## Your task

1. Open `src/PostFeed.sol`.
2. In `publish`, add one to `postCount`. The new value is this post's id.
3. Save the caller as the author in `authorOf[postId]`.
4. Emit `PostPublished` with the id, the caller and the text.
5. Return the id.
6. Run the tests until they all pass.

## Example

- Alice publishes "gm Base". She gets id `1`. The event says `(1, alice, "gm Base")`.
- Bob publishes "first post!". He gets id `2`. The event says `(2, bob, "first post!")`.
- `postCount` is now `2`. `authorOf(2)` is Bob.

## Rules

- Ids start at 1 and go up by one for every post.
- The author is always the caller.
- The text goes in the event. Do not store the text in the contract.

## For coders

```solidity
event PostPublished(uint256 indexed postId, address indexed author, string text);
uint256 public postCount;
mapping(uint256 => address) public authorOf;
function publish(string calldata text) external returns (uint256 postId);
```

- The `string text` field is not indexed, so its full value appears in the log data.
- `authorOf` lets other contracts check who wrote a post, since contracts cannot read events.
- The grader checks ids, `postCount` and `authorOf`. The event is part of the task and is checked in review.
