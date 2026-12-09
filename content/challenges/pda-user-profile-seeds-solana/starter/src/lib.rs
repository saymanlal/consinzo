use anchor_lang::prelude::*;

declare_id!("11111111111111111111111111111111");

/// Longest nickname the profile account has room for, in bytes.
pub const MAX_NICKNAME_LEN: usize = 32;

#[program]
pub mod user_profile {
    use super::*;

    pub fn create_profile(ctx: Context<CreateProfile>, nickname: String) -> Result<()> {
        // TODO 1: reject an empty nickname with ProfileError::EmptyNickname
        // TODO 2: reject a nickname longer than MAX_NICKNAME_LEN with ProfileError::NicknameTooLong
        // TODO 3: save the owner (the signer's key), the nickname and the bump
        //         (the bump Anchor found is in ctx.bumps.profile)
        let _ = (ctx, nickname);
        todo!()
    }

    pub fn update_nickname(ctx: Context<UpdateNickname>, nickname: String) -> Result<()> {
        // TODO 4: run the same two nickname checks, then save the new nickname
        let _ = (ctx, nickname);
        todo!()
    }
}

#[derive(Accounts)]
pub struct CreateProfile<'info> {
    // TODO 5: place this account at a program derived address.
    //         Add the seeds (the word "profile" and the user's key) and `bump`.
    #[account(
        init,
        payer = user,
        space = 8 + Profile::SPACE
    )]
    pub profile: Account<'info, Profile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateNickname<'info> {
    // TODO 6: re-derive the address with the same seeds and the bump stored on the profile.
    #[account(mut)]
    pub profile: Account<'info, Profile>,
    pub user: Signer<'info>,
}

#[account]
pub struct Profile {
    pub owner: Pubkey,
    pub nickname: String,
    pub bump: u8,
}

impl Profile {
    /// owner (32) + string length prefix (4) + nickname bytes + bump (1)
    pub const SPACE: usize = 32 + 4 + MAX_NICKNAME_LEN + 1;
}

#[error_code]
pub enum ProfileError {
    #[msg("Nickname cannot be empty")]
    EmptyNickname,
    #[msg("Nickname is longer than 32 bytes")]
    NicknameTooLong,
}
