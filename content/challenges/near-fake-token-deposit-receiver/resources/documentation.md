# Background: receiving fungible tokens on NEAR

## How a token deposit reaches a contract
On NEAR, tokens are not coins inside your contract. A fungible token (standard NEP-141) is its own contract that keeps a table of balances. To deposit tokens into an application, a user calls `ft_transfer_call(receiver_id, amount, msg)` **on the token contract**. The token contract then:

1. moves `amount` from the user to the receiver in its own table,
2. calls `ft_on_transfer(sender_id, amount, msg)` on the receiver,
3. reads the number the receiver returns (the *unused amount*) and moves that many tokens back to the user.

So the receiver never sees tokens arrive. It is only *told* about them through a method call, and it must decide whether to believe the message.

## Fake token deposits
`ft_on_transfer` is an ordinary public method. If the receiver does not check that the caller (`near.predecessorAccountId()`) is the token contract it expects, then

- anyone can call it directly and claim to have deposited any amount, or
- anyone can deploy a worthless token and "deposit" it as if it were the real one.

## Signer versus predecessor versus sender_id
- `near.predecessorAccountId()` is the contract or account that made *this* call. In `ft_on_transfer` it must be the token contract.
- `near.signerAccountId()` is whoever signed the original transaction, possibly several contracts earlier. If a pool, DAO or wallet contract sends its own tokens because an arbitrary user poked it, that user is the signer but did not pay anything.
- `sender_id` is supplied by the token contract and names the account whose tokens moved. It is trustworthy exactly when the predecessor is the trusted token.

## The unused amount
The value returned from `ft_on_transfer` is refunded by the token. A receiver that credits the full amount *and* returns a non-zero unused amount has counted the same tokens twice. A receiver that does not understand `msg` should return the whole amount so the user gets everything back.

## Asynchronous withdrawals
Sending tokens out is a cross-contract call (`ft_transfer` on the token) followed by a callback in a later block. Other transactions run in between. State must therefore be made safe *before* the call is scheduled: subtract the balance first, and restore it in the callback only if the transfer failed. The callback is public like every other method, so it must check that the caller is the contract itself and that each withdrawal is resolved only once.
