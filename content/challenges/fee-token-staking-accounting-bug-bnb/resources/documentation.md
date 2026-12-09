# Fee-on-Transfer Tokens and Vault Accounting (BNB Chain / Solidity)

BEP-20 is BNB Smart Chain's token standard, the same interface as ERC-20. The standard defines the
function names. It does not define how many tokens arrive after a transfer.

## Tokens that do not deliver the full amount

- **Fee-on-transfer (tax) tokens** send a percentage of each transfer to a treasury, a liquidity
  pool or a burn address. They are very common on BNB Chain.
- **Deflationary tokens** burn part of each transfer.
- Some tokens exempt certain addresses from the fee, or let an owner change the rate at any time.

A contract that receives such a token cannot compute the fee itself in a reliable way. It can only
observe the result.

## The balance-difference pattern

```solidity
uint256 balanceBefore = token.balanceOf(address(this));
token.transferFrom(msg.sender, address(this), amount);
uint256 received = token.balanceOf(address(this)) - balanceBefore;
```

Use `received`, never `amount`, for every piece of accounting that follows.

## The invariant to protect

```text
token.balanceOf(vault) >= totalStaked == sum of stakedOf[user]
```

If the left side can fall below the right side, the vault has promised tokens it does not have, and
the last users to withdraw lose them.

## Reviewing

Search for every `transferFrom` into the contract. For each one, ask what happens if fewer tokens
arrive than were requested. Lending pools, staking contracts, launchpads and DEX routers have all
lost funds this way.

Further reading:

- BEP-20 standard: https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP20.md
- Solidity security considerations: https://docs.soliditylang.org/en/v0.8.28/security-considerations.html
