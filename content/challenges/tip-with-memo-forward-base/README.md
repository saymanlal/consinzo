# Send a Tip with a Message

Social apps on Base let fans tip creators a little ETH with a short note, like "great post!". The money should go straight to the creator, not sit in the app's contract. The app also wants a public record of each tip, so it can show a feed of tips and messages. In this challenge you build that tipping contract.

## What you will build

A contract called `TipWithMemo`. A fan calls `tip` with some ETH, a creator's address and a message. The contract passes all the ETH on to the creator at once, adds it to the creator's running total, and announces the tip with an event.

## What you need to know

- **ETH**: the currency used on Base. Amounts are counted in wei; `1 ether` is 10^18 wei.
- **Payable function**: a function that can receive ETH along with the call.
- **`msg.value`**: how much ETH was sent with the current call.
- **Low-level call**: `address.call{value: x}("")` sends ETH to an address and reports `true` or `false`.
- **Event**: a log entry the contract writes. Apps and indexers read events to build feeds; contracts cannot read them back.
- **Indexed field**: an event field that apps can filter by, such as "all tips to this creator".
- **Creator contract**: a creator may use a smart contract wallet instead of a normal wallet. Some contracts refuse ETH.

## Your task

1. Open `src/TipWithMemo.sol`. The event and the errors are already declared.
2. In `tip`, revert with `ZeroTip()` if no ETH was sent.
3. Revert with `InvalidCreator()` if `creator` is the zero address.
4. Add `msg.value` to `receivedBy[creator]`.
5. Emit `Tipped(msg.sender, creator, msg.value, memo)`.
6. Send the full `msg.value` to `creator` with a low-level call. Revert with `TransferFailed()` if it fails.
7. Run the tests in `test/TipWithMemo.t.sol`.

## Example

- A fan tips 0.01 ETH to a creator with the memo "gm".
- The creator's balance goes up by exactly 0.01 ETH. The `TipWithMemo` contract still holds 0 ETH.
- `receivedBy[creator]` is now 0.01 ETH. A second tip of 0.02 ETH makes it 0.03 ETH.
- The event `Tipped(fan, creator, 0.01 ether, "gm")` appears in the transaction logs.

## Rules

- Every tip must carry some ETH.
- The creator cannot be the zero address.
- The contract never keeps any ETH. All of it goes to the creator in the same call.
- If the creator cannot receive ETH, the whole tip fails, the fan keeps their ETH and nothing is recorded.
- Creators that are smart contract wallets doing a little work when they receive ETH must still be paid.

## For coders

```solidity
mapping(address => uint256) public receivedBy;

event Tipped(address indexed from, address indexed creator, uint256 amount, string memo);

error ZeroTip();
error InvalidCreator();
error TransferFailed();

function tip(address payable creator, string calldata memo) external payable;
```

- Check order: `ZeroTip`, then `InvalidCreator`.
- Use `call{value: msg.value}("")`, not `transfer` or `send`. Those forward only 2300 gas, which is not enough for many smart contract wallets.
- Follow checks, effects, interactions: validate, update `receivedBy`, emit, then call.
- If the call fails, `revert TransferFailed();` also rolls back the `receivedBy` update and the event.
- The test runner cannot read logs, so the tests check the event's signature; reviewers check that you emit it with the right values.
