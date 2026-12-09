# Solution: Referral Registry

The whole job happens in `setReferrer`. It follows the usual pattern: check everything first, then write storage, then emit an event.

1. **Reject the zero address.** `if (referrer == address(0)) revert ZeroAddress();`
   The zero address is the default value of `referrerOf`. If we allowed it to be stored, a user who "set" it would look exactly like a user who never set anything, and could call again. Rejecting it keeps the write-once rule honest and keeps junk out of `referralCount`.

2. **Reject self-referral.** `if (referrer == msg.sender) revert SelfReferral();`
   Without this, anyone could invite themselves and collect their own referral rewards.

3. **Allow only one call per user.** `if (referrerOf[msg.sender] != address(0)) revert AlreadySet();`
   Because step 1 guarantees no stored value is ever zero, a non-zero entry means the user has already chosen. This stops users from moving between referrers to farm rewards and keeps every count correct.

4. **Write storage.** `referrerOf[msg.sender] = referrer;` and `referralCount[referrer] += 1;`
   Using `msg.sender` means nobody can set a referrer for another person.

5. **Emit `ReferrerSet(msg.sender, referrer)`.** Both fields are indexed so a dapp can list everyone a given person invited.

Because all checks come before any write, a call that reverts changes nothing. Solidity also undoes all changes on revert, but putting checks first makes the intent obvious and saves gas on failure.
