use anchor_lang::prelude::*;

declare_id!("11111111111111111111111111111111");

#[program]
pub mod hello_greeting {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, message: String) -> Result<()> {
        // TODO: Store the initial greeting message on greeting_account
        let _ = (ctx, message);
        todo!()
    }

    pub fn set_greeting(ctx: Context<SetGreeting>, message: String) -> Result<()> {
        // TODO: Reject empty messages and update greeting_account.message
        let _ = (ctx, message);
        todo!()
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = user, space = 8 + 4 + 128)]
    pub greeting_account: Account<'info, GreetingAccount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetGreeting<'info> {
    #[account(mut)]
    pub greeting_account: Account<'info, GreetingAccount>,
}

#[account]
pub struct GreetingAccount {
    pub message: String,
}

#[error_code]
pub enum GreetingError {
    #[msg("Greeting message cannot be empty")]
    EmptyMessage,
}
