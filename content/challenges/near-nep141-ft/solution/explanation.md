# Solution Explanation: NEAR NEP-141 Fungible Token

1. **NEP-145 Storage Registration**: `storageDeposit` checks `attachedDeposit >= storageMinDeposit` (`100n`) before allocating storage slots for new accounts without clobbering existing balances.
2. **1-YoctoNEAR & Transfer Invariants**: `ftTransfer` requires `attachedDeposit >= 1n`, registered receiver accounts, strictly positive non-self amounts, and conserves `totalSupply` strictly.
