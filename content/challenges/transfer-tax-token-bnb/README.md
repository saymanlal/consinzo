# Token with a Transfer Tax Sent to the Treasury

Many tokens on BNB Chain keep a small slice of every transfer to fund the project. If Alice sends Bob 100 tokens and the tax is 5%, Bob gets 95 and the project's treasury gets 5. In this challenge you add that tax to a simple token. You also build the admin controls that set the tax rate and pick which wallets do not pay it.

## What you will build

A token contract called `TaxToken`. Balances, approvals and `transferFrom` already work. You finish the internal `_transfer` function so it takes the tax, and you write the owner-only functions `setTaxBps` and `setTaxExempt`.

## What you need to know

- **Token**: a contract that keeps a balance for every address and lets people send those balances to each other.
- **BEP-20**: the standard set of functions a token on BNB Chain offers, such as `transfer`, `approve` and `balanceOf`.
- **Treasury**: the project's wallet that collects the tax.
- **Basis points (bps)**: hundredths of a percent. 100 bps = 1%, 10,000 bps = 100%.
- **Tax exempt**: a wallet that never pays the tax, such as the owner or a trading pool.
- **Allowance**: how many tokens a spender is allowed to move for you with `transferFrom`.
- **Total supply**: the number of tokens that exist. A tax moves tokens; it never creates or destroys them.
- **Owner**: the address that deployed the token. Only it can change tax settings.

## Your task

1. In `_transfer`, work out the tax: `amount * taxBps / 10,000`.
2. Make the tax zero when the sender or the recipient is tax exempt.
3. Take the full `amount` from the sender.
4. Give `amount - tax` to the recipient and emit `Transfer(from, to, amount - tax)`.
5. If the tax is above zero, give it to the treasury and emit `Transfer(from, treasury, tax)`.
6. Write `setTaxBps`: owner only, and revert with `TaxTooHigh()` above `MAX_TAX_BPS` (1,000 bps = 10%).
7. Write `setTaxExempt`: owner only, store the flag and emit `TaxExemptUpdated`.

## Example

The tax is 500 bps (5%). Alice has 10,000 tokens.

- Alice sends Bob 1,000. Alice now has 9,000, Bob has 950 and the treasury has 50.
- The owner marks Bob as exempt. Alice sends Bob 500. Bob gets the full 500.
- Bob approves Carol for 2,000. Carol moves 2,000 from Bob to Dave. Dave gets 1,900, the treasury gets 100 and Carol's allowance drops by the full 2,000.
- The owner tries `setTaxBps(1001)`. It fails with `TaxTooHigh()`.

## Rules

- The owner and the treasury start as tax exempt (the constructor does this).
- The sum of all balances must always equal `totalSupply`.
- Do not change `transfer`, `approve`, `transferFrom` or the constructor.
- Use the custom errors already declared.

## For coders

```solidity
uint256 public constant MAX_TAX_BPS = 1000;
uint256 public constant BPS_DENOMINATOR = 10_000;
mapping(address => bool) public isTaxExempt;

function setTaxBps(uint256 newBps) external;                 // onlyOwner, newBps <= MAX_TAX_BPS
function setTaxExempt(address account, bool exempt) external; // onlyOwner
function _transfer(address from, address to, uint256 amount) internal;
```

- `tax = (amount * taxBps) / BPS_DENOMINATOR`. Integer division rounds down, so 3% of 99 wei is 2 wei.
- Skip the tax when `isTaxExempt[from] || isTaxExempt[to]`.
- `transferFrom` already spends the full `amount` from the allowance before calling `_transfer`. Do not change that.
- Emit `TaxBpsUpdated(oldBps, newBps)` before you overwrite `taxBps`.
- A tax of exactly 1,000 bps is allowed. 1,001 is not.
