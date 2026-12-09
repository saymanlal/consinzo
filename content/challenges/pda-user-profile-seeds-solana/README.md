# Create One Profile per Wallet with a PDA

Many apps let each user have exactly one profile. On Solana, data lives in accounts, and every account has an address. In this challenge you make the program work out the address of a profile from the user's wallet. Because the address is worked out from the wallet, each wallet gets one profile and nobody else can use it.

## What you will build

A small Anchor program with two instructions:

- `create_profile` creates the profile account for the wallet that signs and saves a nickname.
- `update_nickname` changes the nickname on that same profile.

## What you need to know

- **Account**: a piece of storage on Solana. It has an address and holds data.
- **Program**: the Solana word for a smart contract.
- **Wallet**: an account controlled by a secret key. It can sign transactions.
- **Signer**: a wallet that signed the current transaction. This proves who is calling.
- **Program derived address (PDA)**: an address the program calculates from some inputs. No secret key exists for it, so only the program controls it.
- **Seeds**: the inputs used to calculate a PDA. Same seeds, same address.
- **Bump**: one extra byte added to the seeds so the result is a valid PDA. Anchor finds it for you.
- **Anchor**: the most common framework for writing Solana programs in Rust.

## Your task

Work in `src/lib.rs`.

1. In the `CreateProfile` struct, add `seeds = [b"profile", user.key().as_ref()]` and `bump` to the `profile` account, next to `init`.
2. In `create_profile`, reject an empty nickname with `ProfileError::EmptyNickname` and a nickname longer than `MAX_NICKNAME_LEN` bytes with `ProfileError::NicknameTooLong`.
3. Still in `create_profile`, save three things on the profile: the owner (the signer's key), the nickname, and the bump from `ctx.bumps.profile`.
4. In the `UpdateNickname` struct, add the same seeds to the `profile` account, and use the saved bump with `bump = profile.bump`.
5. In `update_nickname`, run the same two nickname checks and save the new nickname.
6. Remove every `todo!()`.

## Example

Alice calls `create_profile("alice")`.

- The program calculates an address from the word `profile` and Alice's wallet key.
- A new account is created at that address with `nickname = "alice"`.

Bob calls `create_profile("bob")`. His wallet key is different, so his address is different. He gets his own profile.

Alice calls `update_nickname("alice2")`. The program calculates the address again from Alice's key and finds her profile. If Bob tried to pass Alice's profile, the address would not match his key and the transaction would fail.

## Rules

- Keep the instruction names and the account field names as they are.
- The seeds must be exactly the word `profile` followed by the signer's key.
- `user` must stay a `Signer` in both structs.
- Do not change the stored bump after the profile is created.
- A nickname must have between 1 and 32 bytes.

## For coders

Signatures:

```rust
pub fn create_profile(ctx: Context<CreateProfile>, nickname: String) -> Result<()>
pub fn update_nickname(ctx: Context<UpdateNickname>, nickname: String) -> Result<()>
```

- `init` with `seeds` and a bare `bump` makes Anchor call `find_program_address` and store the canonical bump in `ctx.bumps.profile`.
- `bump = profile.bump` in the update struct checks the address with `create_program_address`, which costs less compute than searching again.
- Use plain `init`. A second `create_profile` from the same wallet must fail because the account already exists.
- The account space is fixed (`Profile::SPACE`), so the length check is what stops a nickname from overflowing the account.
- The tests read your source text. They ignore comments, so the answer has to be real code.
