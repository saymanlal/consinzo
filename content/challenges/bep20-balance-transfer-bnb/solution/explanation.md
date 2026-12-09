# Solution: Simple BEP-20 Balances and Transfer

## 1. Mint in the constructor

```solidity
totalSupply = initialSupply;
_balances[msg.sender] = initialSupply;
emit Transfer(address(0), msg.sender, initialSupply);
```

The token has no `mint` function, so the constructor is the only place coins are created. Giving
everything to `msg.sender` (the deployer) makes the sum of balances equal `totalSupply` from the very
first block. The `Transfer` from `address(0)` is the BEP-20 convention for "these coins were
created"; BscScan and wallets use it to show where the supply came from.

## 2. Read balances

`balanceOf` returns `_balances[account]`. A mapping returns 0 for any address that was never written,
so unknown wallets correctly show an empty balance.

## 3. Validate before changing state in `transfer`

```solidity
if (to == address(0)) revert ZeroAddress();
uint256 available = _balances[msg.sender];
if (available < amount) revert InsufficientBalance(available, amount);
```

- **Zero recipient check**: nobody holds the key for `address(0)`. A transfer there destroys coins
  while `totalSupply` still counts them, so the number shown to users would be a lie.
- **Balance check**: Solidity 0.8 would panic on underflow anyway, but a panic tells the user
  nothing. The custom error carries the real balance and the requested amount, which front ends can
  show directly ("you have 750, you tried to send 5000").

Both checks run before any write, so a failing call changes nothing.

## 4. Move the coins

```solidity
unchecked { _balances[msg.sender] = available - amount; }
_balances[to] += amount;
```

The subtraction is `unchecked` because the check above already proves it cannot underflow; this
saves a little gas. The addition is left checked. It cannot overflow because all balances together
equal `totalSupply`, and the checked form keeps that guarantee visible to readers.

The recipient's balance is read from storage *after* the sender's write. If `to == msg.sender`, the
second line reads the already-reduced value and adds the amount back, so a self-transfer nets to
zero. Caching both balances first and writing them back at the end would overwrite the first write
and create coins out of nothing.

## 5. Emit and return

`emit Transfer(msg.sender, to, amount)` records the movement, and `return true` follows the BEP-20
interface, where callers (DEX routers, launchpads) check the returned bool.
