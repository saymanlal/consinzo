# Solution: Wrapped BNB

## 1. `deposit`: credit what was sent

```solidity
function deposit() public payable {
    balanceOf[msg.sender] += msg.value;
    emit Deposit(msg.sender, msg.value);
}
```

`payable` lets the function accept BNB, and `msg.value` is exactly how much arrived. Crediting that
amount keeps the one-to-one backing: every wrapped unit has a real BNB unit sitting in the contract.
The function is `public` so `receive()` can reuse it.

## 2. `receive`: plain transfers count too

```solidity
receive() external payable { deposit(); }
```

Users and other contracts often just send BNB to the WBNB address. Without `receive()` such a
transfer would revert; with an empty `receive()` the BNB would be accepted but never credited, and
the sender would lose it. Calling `deposit()` gives both paths identical behaviour and one place to
maintain.

## 3. `withdraw`: check, burn, then pay

```solidity
uint256 available = balanceOf[msg.sender];
if (available < amount) revert InsufficientBalance(available, amount);
unchecked { balanceOf[msg.sender] = available - amount; }
(bool ok, ) = payable(msg.sender).call{value: amount}("");
if (!ok) revert BNBTransferFailed();
emit Withdrawal(msg.sender, amount);
```

- **Balance check**: you can only unwrap what you wrapped. The custom error carries both numbers so
  a front end can explain the failure. Without this check one user could withdraw another user's
  BNB.
- **Burn before sending (checks-effects-interactions)**: the low-level call hands control to the
  recipient. If the recipient is a contract, its `receive()` can call `withdraw` again. Because the
  balance is already reduced, that second call fails the balance check. If the balance were reduced
  *after* the call, the attacker could withdraw repeatedly with one deposit and drain other users.
- **`unchecked`**: the check above proves the subtraction cannot underflow.
- **Low-level `call` with a success check**: `call` forwards enough gas for smart-contract wallets,
  unlike `transfer`/`send`. It does not revert on its own, so the returned `ok` must be checked.
  Reverting with `BNBTransferFailed()` also undoes the burn, so a user whose wallet cannot receive
  BNB keeps their wrapped balance.

## 4. `totalSupply`: the BNB held

```solidity
return address(this).balance;
```

The supply of a wrapped coin is, by definition, the native coin backing it. Reading the real balance
means there is no second counter that could drift out of sync with reality.
