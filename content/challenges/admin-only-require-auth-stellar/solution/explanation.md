# Explanation: Protect a Setting with require_auth

## The approach, step by step

1. **Load the admin from storage.**
   `initialize` stored the admin under `DataKey::Admin`. `set_fee` reads it back with `env.storage().instance().get(&DataKey::Admin)`.
   The read returns `Option<Address>`. We call `.expect("not initialized")`, so a contract that was never initialized panics instead of continuing with no admin.

2. **Ask the admin to authorise the call.**
   `admin.require_auth()` stops the call unless that exact address signed it.

3. **Check the limit.**
   `if new_fee > MAX_FEE { panic!("fee too high"); }` rejects 1001 and above. The comparison is strict, so 1000 is still accepted.

4. **Write the fee.**
   Only after both checks pass do we call `env.storage().instance().set(&DataKey::Fee, &new_fee)`.

5. **Read with a default.**
   `get_fee` returns `get(&DataKey::Fee).unwrap_or(0)`. A missing key is not an error here, it just means "no fee yet".

## Why each check exists

- **Admin comes from storage, not from an argument.** `require_auth()` proves that an address signed. It does not decide who is allowed. If `set_fee` took `admin: Address` as a parameter, an attacker would pass their own address, sign with their own key, and the check would pass. Reading the admin from storage ties the check to the one address chosen at setup.
- **Panic when the admin is missing.** Without it, an uninitialized contract would have no owner and the function would need some fallback. Any fallback is a way in for an attacker.
- **Auth first, write last.** A panic in Soroban rolls back the whole call, so a late check would still be safe here. Putting checks first is still the habit to build: it makes the code easy to review, and it stays correct when the function later grows calls to other contracts.
- **The fee limit.** Even a trusted admin can make a typo. A hard upper bound keeps one bad transaction from setting an absurd fee.
- **`get_fee` has no auth.** Reading public data should be free for everyone. Requiring a signature would make the contract harder to use and protect nothing.
