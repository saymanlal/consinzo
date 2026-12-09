# Solution walkthrough

## The idea

A profile should belong to exactly one wallet. Instead of letting the caller choose any address, the program calculates the address from the word `profile` and the caller's wallet key. That calculated address is a program derived address (PDA).

## Step 1: seeds and bump on `init`

```rust
#[account(
    init,
    payer = user,
    space = 8 + Profile::SPACE,
    seeds = [b"profile", user.key().as_ref()],
    bump
)]
pub profile: Account<'info, Profile>,
```

- `b"profile"` keeps profile addresses apart from any other kind of PDA the program may add later.
- `user.key().as_ref()` makes the address different for every wallet. Without it there would be a single shared profile.
- The bare `bump` asks Anchor to find the canonical bump, the first value that produces a valid PDA.
- `init` fails if the account already exists, so a wallet cannot create a second profile or reset the first one.

## Step 2: check the nickname

```rust
require!(!nickname.is_empty(), ProfileError::EmptyNickname);
require!(nickname.len() <= MAX_NICKNAME_LEN, ProfileError::NicknameTooLong);
```

The account is created with a fixed size. A nickname longer than the reserved 32 bytes would not fit when Anchor writes the account back, so the program rejects it with a clear error first. The same checks run in `update_nickname`, because that instruction writes the same field.

## Step 3: save the bump

```rust
profile.owner = ctx.accounts.user.key();
profile.nickname = nickname;
profile.bump = ctx.bumps.profile;
```

Anchor stores the bump it found in `ctx.bumps`, under the name of the account field. Saving it means later instructions do not have to search for it again.

## Step 4: re-derive on update

```rust
#[account(mut, seeds = [b"profile", user.key().as_ref()], bump = profile.bump)]
pub profile: Account<'info, Profile>,
pub user: Signer<'info>,
```

- The seeds are the same as in step 1, so the only profile that passes this check is the one derived from the signer's key.
- `bump = profile.bump` uses the stored bump. This is cheaper than a bare `bump`, which would repeat the search.
- `user` is a `Signer`, so the caller must really control that wallet. Together with the seeds this is the access control: nobody can pass another wallet's profile, because its address would not match their own key.

## Step 5: only change the nickname

`update_nickname` writes `nickname` and nothing else. The owner and bump were set once at creation and must stay the same, otherwise the stored bump would no longer match the address.
