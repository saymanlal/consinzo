# Claim a Unique Username

On Base, people often pick a short public name, such as `alice`, instead of sharing a long wallet address. Each name can belong to only one person, and whoever asks first gets it. In this challenge you build the contract that hands out those usernames and lets anyone look them up.

## What you will build

A contract called `HandleRegistry`. Anyone can claim a free username of the right length. The contract remembers who owns each username and which username each wallet owns.

## What you need to know

- **Handle**: a username, such as `alice` or `base_fan`.
- **Address**: the account number of a wallet on the blockchain.
- **First come, first served**: the first wallet to claim a handle owns it. Later claims for the same handle fail.
- **Byte**: one unit of stored text. Plain letters and digits are 1 byte each. Accented letters and emoji take 2 to 4 bytes.
- **Zero address**: `address(0)`. A lookup returns it when nobody owns the handle.
- **Custom error**: a named reason for failure, such as `HandleTaken()`.

## Your task

1. Open `src/HandleRegistry.sol`. The lookups `ownerOf` and `handleOf` are already written.
2. In `claim`, revert with `InvalidLength()` unless the handle is 3 to 16 bytes long.
3. Revert with `HandleTaken()` if somebody already owns the handle.
4. Revert with `AlreadyHasHandle()` if the caller already owns a handle.
5. Otherwise record the caller as the handle's owner, and the handle as the caller's handle.
6. Run the tests in `test/HandleRegistry.t.sol`.

## Example

- Alice claims `alice`. `ownerOf("alice")` returns Alice's address. `handleOf(alice)` returns `"alice"`.
- Bob tries to claim `alice`. It fails with `HandleTaken()`.
- Alice tries to claim `alice2`. It fails with `AlreadyHasHandle()`.
- Bob tries to claim `bo`. It fails with `InvalidLength()`, because it is only 2 bytes.

## Rules

- A handle must be at least 3 and at most 16 bytes long. 3 and 16 are both allowed.
- Each handle has at most one owner, forever.
- Each wallet can own at most one handle.
- Handles are compared exactly. `Alice` and `alice` are different handles.
- A failed claim changes nothing.

## For coders

```solidity
uint256 public constant MIN_LENGTH = 3;
uint256 public constant MAX_LENGTH = 16;

error HandleTaken();
error InvalidLength();
error AlreadyHasHandle();

function claim(string calldata handle) external;
function ownerOf(string calldata handle) external view returns (address); // address(0) if unclaimed
function handleOf(address account) external view returns (string memory); // "" if none
```

- Check order: `InvalidLength`, then `HandleTaken`, then `AlreadyHasHandle`.
- Length is `bytes(handle).length`, a byte count, not a character count. `unicode"éa"` is 3 bytes and is valid.
- A mapping with a `string` key hashes the key, so lookups cost the same for any length.
- An empty string from `handleOf` means "no handle yet". Since handles are at least 3 bytes, that is never ambiguous.
