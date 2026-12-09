# Wrapped BNB (BNB Chain / Solidity)

BNB is the native coin of BNB Smart Chain. It is not a BEP-20 token, so it has no `approve` or
`transferFrom`. DEXes and pools work with BEP-20 tokens, so they use **WBNB**: a contract that holds
BNB and gives you an equal token balance. 1 WBNB can always be swapped back for 1 BNB.

Concepts used in this challenge:

- **`payable`**: a function marked `payable` can receive BNB. `msg.value` is the amount sent, in wei (1 BNB = 10^18 wei).
- **`receive()`**: runs when someone sends BNB with no function call, like a plain wallet transfer.
- **`address(this).balance`**: how much native BNB the contract holds right now.
- **Low-level call**: `payable(to).call{value: amount}("")` sends BNB and returns `(bool success, bytes data)`. Always check `success`.
- **Checks-effects-interactions**: check inputs, update your own storage, and only then call other addresses. This blocks re-entrancy, where the receiver calls back into your contract before you finished.

Further reading:

- Receive Ether function: https://docs.soliditylang.org/en/v0.8.28/contracts.html#receive-ether-function
- Re-entrancy and security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
- Units (wei, ether): https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html
