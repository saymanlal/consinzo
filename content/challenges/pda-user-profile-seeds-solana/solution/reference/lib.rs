use anchor_lang::prelude::*;

declare_id!("11111111111111111111111111111111");

/// Longest nickname the profile account has room for, in bytes.
pub const MAX_NICKNAME_LEN: usize = 32;

#[program]
pub mod user_profile {
    use super::*;

    pub fn create_profile(ctx: Context<CreateProfile>, nickname: String) -> Result<()> {
        require!(!nickname.is_empty(), ProfileError::EmptyNickname);
        require!(nickname.len() <= MAX_NICKNAME_LEN, ProfileError::NicknameTooLong);

        let profile = &mut ctx.accounts.profile;
        profile.owner = ctx.accounts.user.key();
        profile.nickname = nickname;
        profile.bump = ctx.bumps.profile;
        Ok(())
    }

    pub fn update_nickname(ctx: Context<UpdateNickname>, nickname: String) -> Result<()> {
        require!(!nickname.is_empty(), ProfileError::EmptyNickname);
        require!(nickname.len() <= MAX_NICKNAME_LEN, ProfileError::NicknameTooLong);

        ctx.accounts.profile.nickname = nickname;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateProfile<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + Profile::SPACE,
        seeds = [b"profile", user.key().as_ref()],
        bump
    )]
    pub profile: Account<'info, Profile>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateNickname<'info> {
    #[account(
        mut,
        seeds = [b"profile", user.key().as_ref()],
        bump = profile.bump
    )]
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
