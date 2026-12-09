# Fix a Staking Vault That Miscounts Fee-on-Transfer Tokens

`StakingVault` is a simple vault on BNB Smart Chain. Users put a BEP-20 token in with `stake` and take it out with `unstake`. The vault keeps a record of how much it owes each user.

The vault works with ordinary tokens. It breaks with fee-on-transfer tokens, which are common on BNB Chain. Your job is to find the accounting bug and fix it.

## What you need to know

- **BEP-20**: the token standard on BNB Smart Chain. It is the same as Ethereum's ERC-20.
- **Fee-on-transfer token**: a token that keeps part of every transfer. If you send 1000 of a token with a 10% fee, the receiver gets 900. The other 100 go to a treasury or are burned.
- **`transferFrom(from, to, amount)`**: moves tokens on behalf of `from`, after `from` has approved the caller. `amount` is what leaves the sender. It is not always what reaches the receiver.
- **`balanceOf(account)`**: how many tokens an account holds right now.
- **Solvent**: able to pay everything you owe. The vault is solvent when it holds at least `totalStaked` tokens.

## The bug

Alice stakes 1000 of a token with a 10% fee.

```text
Alice calls stake(1000)
  the token moves 1000 out of Alice's wallet
  the vault receives 900
  the vault records stakedOf[Alice] = 1000      <- 100 tokens that do not exist
```

The vault now owes 1000 and holds 900. With one user, the last withdrawal simply fails. With many users, it is worse: whoever leaves first is paid in full with tokens that belong to the others. An attacker can repeat `stake` and `unstake` and remove other users' tokens from the vault on every round, until it is empty.

## Your task

Patch `src/StakingVault.sol` so the vault only credits tokens that actually arrived.

1. In `stake`, find out how many tokens the vault received from the transfer.
2. Credit that number to `stakedOf[msg.sender]` and to `totalStaked`, and return it as `received`.
3. If nothing arrived, revert with `ZeroAmount()`.

Do not change `unstake`. It is correct once `stake` records the right number.

## Example

Token with a 10% fee. Alice and Bob each start with 10,000.

```text
stake(1000)    by ALICE  -> returns 900, stakedOf(ALICE) = 900, vault holds 900
stake(2500)    by BOB    -> returns 2250, totalStaked = 3150, vault holds 3150
unstake(901)   by ALICE  -> reverts InsufficientStake(900, 901)
unstake(900)   by ALICE  -> vault sends 900, Alice receives 810 (the token takes its fee again)
stake(0)       by ALICE  -> reverts ZeroAmount()
```

With a token that has no fee, `stake(1000)` returns 1000 and everything works as before.

## Rules

- Do not rename the contract, functions, events or errors. The tests use these names.
- Do not hard-code a fee rate. The vault must work with any fee, including 0, and with a fee that changes over time.
- After every call, `token.balanceOf(vault)` must be at least `totalStaked`.
- `totalStaked` must always equal the sum of all `stakedOf` values.
- Keep the existing checks: `ZeroAmount()` for an amount of 0, `InsufficientStake(staked, requested)` when a user asks for more than their stake, `TransferFailed()` when the token returns `false`.

## How to work on it

1. Read `src/StakingVault.sol`. The `TODO: VULNERABLE` comment marks the place.
2. Read the public tests in `test/StakingVault.t.sol`. They include a small fee token (`FeeTokenMock`) so you can see exactly how the fee is taken.
3. Change `stake`, then run the public tests.
4. Submit. The hidden suite runs the real attack (a contract that loops `stake` and `unstake`) and checks that no other user's tokens can be removed.

## For coders

Interface (unchanged):

```solidity
function stake(uint256 amount) external returns (uint256 received);
function unstake(uint256 amount) external;
function stakedOf(address user) external view returns (uint256);
function totalStaked() external view returns (uint256);

error ZeroAmount();
error InsufficientStake(uint256 staked, uint256 requested);
error TransferFailed();
```

Edge cases:

- A fee that rounds down to 0 (for example 10% of 9 wei) means the full amount arrives and is credited.
- A token that keeps 100% of the transfer delivers nothing: revert with `ZeroAmount()`.
- The fee on the way out is the token's business. `unstake(900)` sends 900 from the vault, and the user receives what the token lets through.
