# How the reference solution works

The contract keeps two lookups that must always agree:

- `_ownerOf[handle]` gives the address that owns a handle (`address(0)` if nobody does).
- `_handleOf[account]` gives the handle an address owns (`""` if none).

`claim` runs three checks, in a fixed order, and only then writes:

1. **Length.** `bytes(handle).length` is the size of the string in bytes. Anything shorter than 3 or longer than 16 reverts with `InvalidLength()`. The comparisons are `< MIN_LENGTH` and `> MAX_LENGTH`, so 3 and 16 themselves are accepted. Bytes, not characters, are counted: this is what Solidity can measure cheaply, and it bounds the storage a claim can use. The empty string fails here too, which is important because an empty string is how the contract recognises "no handle".

2. **Uniqueness of the handle.** If `_ownerOf[handle]` is not the zero address, someone already owns it and the call reverts with `HandleTaken()`. Without this check a later caller could overwrite the owner and steal the name.

3. **One handle per address.** If `_handleOf[msg.sender]` is non-empty, the caller already has a handle and the call reverts with `AlreadyHasHandle()`. Without this check one wallet could hoard many names, and its old handle would still point at it while `handleOf` pointed somewhere else, breaking the two-way link.

4. **Write both directions.** `_ownerOf[handle] = msg.sender` and `_handleOf[msg.sender] = handle` are set together so the forward and reverse lookups never disagree.

Because a revert undoes all changes, a failed claim leaves both mappings untouched, so the handle stays available for someone else.
