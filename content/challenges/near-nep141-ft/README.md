# NEAR NEP-141 Fungible Token & Storage Registration

## Objective
Implement `Nep141Token` in `src/Nep141Token.ts` following NEAR's NEP-141 core token and NEP-145 storage registration semantics.

## Specification
1. Constructor `new Nep141Token(name: string, symbol: string, initialSupply: bigint)`:
   - Registers `owner = near.predecessorAccountId()`, sets `totalSupply = initialSupply`, and credits `owner` with `initialSupply`.
2. `storageDeposit(accountId?: string): void`:
   - Requires `near.attachedDeposit() >= this.storageMinDeposit` (`100n`), defaulting `accountId` to `near.predecessorAccountId()`.
   - Marks account as registered with `0n` balance if not already registered.
3. `ftTransfer(receiverId: string, amount: bigint): void`:
   - Requires `near.attachedDeposit() >= 1n` (1-yoctoNEAR guard).
   - Requires `amount > 0n`, `receiverId !== sender`, registered receiver account (`registered.containsKey(receiverId)`), and `senderBalance >= amount`.
   - Debits `sender` and credits `receiverId`, conserving `totalSupply`.
4. `ftBurn(amount: bigint): void`:
   - Requires `amount > 0n` and `callerBalance >= amount`, reducing caller's balance and `totalSupply`.
5. View helpers: `ftBalanceOf(accountId)`, `ftTotalSupply()`, `isRegistered(accountId)`.
