# Solution: BEP-20 Allowances

## 1. `approve`: overwrite and announce

```solidity
_allowances[msg.sender][spender] = amount;
emit Approval(msg.sender, spender, amount);
return true;
```

The caller is always the owner, so the key is `msg.sender` first and `spender` second. The value is
*replaced*, not added. Users lower or revoke an approval by calling `approve(spender, 0)` or a smaller
number. If `approve` added, there would be no way to reduce a permission once granted. The
`Approval` event lets wallets and tools such as BscScan's approval checker list what a user has
approved.

## 2. `allowance`: a plain read

`return _allowances[owner][spender];` — missing entries read as 0, so "never approved" and
"fully spent" look the same, which is correct.

## 3. `transferFrom`: spend permission, then move coins

```solidity
uint256 current = _allowances[from][msg.sender];
if (current != type(uint256).max) {
    if (current < amount) revert InsufficientAllowance();
    unchecked { _allowances[from][msg.sender] = current - amount; }
}
_transfer(from, to, amount);
return true;
```

- **Which allowance**: the owner is `from`, the spender is whoever is calling (`msg.sender`). Reading
  `_allowances[msg.sender][from]` instead would check the permission in the wrong direction: an
  attacker could call `approve(victim, hugeAmount)` themselves and then pull the victim's coins.
- **Unlimited approvals**: many users approve a router once with `type(uint256).max` so they do not
  pay for an approval before every swap. By convention that value is never decreased. Skipping the
  write also saves a storage update on every swap.
- **Allowance check**: without it, any address could move anyone's coins. The custom error is cheaper
  than a revert string and easy for front ends to decode.
- **`unchecked`**: the check above proves `current >= amount`, so the subtraction cannot underflow.
- **Reuse `_transfer`**: the existing helper already rejects `address(0)`, checks the balance with
  `InsufficientBalance`, updates both balances safely and emits `Transfer`. Duplicating it would
  risk the two copies drifting apart.

If `_transfer` reverts (for example, too few coins), the whole transaction reverts and the allowance
reduction is rolled back as well, so the user never loses permission for a transfer that did not
happen.
