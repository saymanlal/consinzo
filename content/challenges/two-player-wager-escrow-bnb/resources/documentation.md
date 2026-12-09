# Two-Player Wager Escrow (BNB Chain / Solidity)

Concepts used in this challenge:

- **Payable functions and `msg.value`**: `createMatch` and `joinMatch` accept BNB. The amount attached to the call is `msg.value`, and it is added to the contract's balance automatically.
- **Enums as state machines**: `Status` lists every stage a match can be in. Checking `m.status` at the top of each function is the simplest way to make illegal transitions impossible.
- **Structs in mappings**: `mapping(uint256 => Match)` stores one record per match id. `Match storage m = matches[id];` gives a reference you can update in place.
- **Custom errors**: `error NotReferee();` and `revert NotReferee();` are cheaper than string messages and easy for tests to match by selector.
- **Sending BNB**: `payable(to).call{value: amount}("")` forwards all gas and returns a success flag. Always check it.
- **Checks, effects, interactions**: validate inputs, then update storage, then make external calls. This order prevents reentrancy problems.
- **Time**: `block.timestamp` is the block time in seconds. `1 days` equals `86400`.

Further reading:

- Solidity by Example (Safe Remote Purchase uses a similar escrow state machine): https://docs.soliditylang.org/en/latest/solidity-by-example.html
- BNB Smart Chain developer quick guide: https://docs.bnbchain.org/bnb-smart-chain/developers/quick-guide/
