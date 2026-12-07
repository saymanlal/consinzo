import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-solana-mod-1": [
    {
      title: "The Solana Virtual Machine",
      explain: [
        "The Solana Virtual Machine, or SVM, is the part of a Solana validator that runs on-chain programs. Programs are usually written in Rust and compiled to a compact bytecode format that the SVM executes.",
        "Its main design choice is parallel execution. Each transaction declares in advance which pieces of state it will touch, so the SVM can run transactions that do not overlap at the same time on different CPU cores. This is a large part of why Solana can process many transactions with low fees. It also shapes how you write programs, as the next lessons show.",
      ],
      keyPoints: [
        "The SVM runs compiled programs, most often written in Rust.",
        "It runs non-overlapping transactions in parallel.",
      ],
    },
    {
      title: "Programs hold code, accounts hold data",
      explain: [
        "On Solana a program is the equivalent of a smart contract, but it contains only code. It has no variables of its own. All data lives in accounts, which are separate entries on the chain, each with an address, a balance and a block of bytes.",
        "When you call a program you pass in the accounts it should work on. The program reads and changes the bytes of those accounts. One program can therefore serve many users, each with their own data account. Anchor, the most common Solana framework, lets you describe account data as a Rust struct.",
      ],
      example: {
        lang: "Rust",
        code: `// Inside the #[program] module: the logic
pub fn increment(ctx: Context<Increment>) -> Result<()> {
    ctx.accounts.counter.count += 1;
    Ok(())
}

// The data, stored in its own account
#[account]
pub struct Counter { pub count: u64 }
#[derive(Accounts)]
pub struct Increment<'info> {
    #[account(mut)]
    pub counter: Account<'info, Counter>,
}`,
        caption: "The program holds the logic, while the count lives in a separate Counter account passed into the call.",
      },
      keyPoints: [
        "Programs are stateless code.",
        "Data lives in accounts that are passed to the program on each call.",
      ],
    },
    {
      title: "Account owners",
      explain: [
        "Every account has an owner, which is a program. Only the owner program may change the account's data or take lamports out of it. Anyone may read an account or send lamports to it.",
        "A normal wallet account is owned by the System Program, a built-in program that handles transfers and creates accounts. A data account created for your program is owned by your program. This rule is the base of Solana security: if an account is owned by your program, only your code could have written its data.",
      ],
      example: {
        lang: "Bash",
        code: `solana account <ADDRESS>

# Output includes lines like:
#   Balance: 1.5 SOL
#   Owner: 11111111111111111111111111111111
#   Executable: false
# The owner shown here is the System Program, so this is a wallet.`,
        caption: "The CLI shows which program owns an account and whether the account is a program.",
      },
      keyPoints: [
        "Only the owner program can modify an account's data.",
        "Wallets are owned by the System Program; program data accounts by your program.",
      ],
    },
    {
      title: "SOL and lamports",
      explain: [
        "SOL is Solana's native coin. It pays transaction fees and the deposit needed to store data. Its smallest unit is the lamport, and 1 SOL equals 1,000,000,000 lamports.",
        "Programs and APIs always use lamports, stored as whole numbers, so there are no rounding errors. Convert to SOL only when showing a value to a person. Every account has a lamport balance, including data accounts and programs, not only wallets.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";

const connection = new Connection("https://api.devnet.solana.com");
const address = new PublicKey("11111111111111111111111111111111");

const lamports = await connection.getBalance(address);
console.log(lamports / LAMPORTS_PER_SOL, "SOL");`,
        caption: "Balances are returned in lamports and divided by one billion for display.",
      },
      keyPoints: [
        "1 SOL = 1,000,000,000 lamports.",
        "On-chain amounts are always whole lamports.",
      ],
    },
  ],
  "eco-solana-mod-2": [
    {
      title: "Transactions and instructions",
      explain: [
        "An instruction is one call to one program. It names the program, lists the accounts involved and carries the input data as bytes. A transaction bundles one or more instructions with the signatures that authorise them.",
        "A transaction is atomic: if any instruction fails, none of its changes are kept. This lets you combine steps safely, such as creating an account and then using it. Each transaction also includes a recent blockhash, a reference to a recent block, so it expires if it is not processed soon.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";

const instruction = SystemProgram.transfer({
  fromPubkey: payer.publicKey,
  toPubkey: recipient,
  lamports: 1_000_000,
});

const tx = new Transaction().add(instruction);
const signature = await sendAndConfirmTransaction(connection, tx, [payer]);`,
        caption: "One transfer instruction is wrapped in a transaction, signed by the payer and sent.",
      },
      keyPoints: [
        "An instruction calls one program with accounts and data.",
        "A transaction groups instructions and succeeds or fails as a whole.",
      ],
    },
    {
      title: "Listing accounts so transactions can run in parallel",
      explain: [
        "Each instruction must list every account it will use and mark it as read-only or writable, and as a signer or not. A program cannot reach an account that was not listed.",
        "The network uses these lists for scheduling. Two transactions that write to different accounts can run at the same time. Two that write to the same account must run one after the other. Many transactions may read the same account together. For you this means designing data so that users write to their own accounts, not one shared account that everybody queues for.",
      ],
      example: {
        lang: "Rust",
        code: `use solana_program::instruction::{AccountMeta, Instruction};

let ix = Instruction {
    program_id,
    accounts: vec![
        // writable, not a signer
        AccountMeta::new(counter_account, false),
        // read-only, must sign
        AccountMeta::new_readonly(user, true),
    ],
    data: vec![0],
};`,
        caption: "Each account in an instruction is marked writable or read-only, and signer or not.",
      },
      keyPoints: [
        "Every account used must be declared up front.",
        "Writes to the same account are serialised; separate accounts run in parallel.",
      ],
    },
    {
      title: "Rent and the rent-exempt minimum",
      explain: [
        "Storing data on Solana requires a deposit of SOL, called rent, held in the account itself. The amount depends on how many bytes the account stores. An account that holds at least this rent-exempt minimum stays on chain; new accounts must be created with that amount.",
        "The deposit is not spent. When an account is closed, its lamports are returned to an address you choose. So think of rent as a refundable deposit for space. Allocate only the bytes you need, and close accounts you no longer use.",
      ],
      example: {
        lang: "Bash",
        code: `# Deposit needed to keep a 100-byte account on chain
solana rent 100

# A larger account needs a larger deposit
solana rent 1000`,
        caption: "The CLI prints the rent-exempt minimum for an account of a given size.",
      },
      keyPoints: [
        "Accounts need a SOL deposit proportional to their size.",
        "The deposit comes back when the account is closed.",
      ],
    },
    {
      title: "Program derived addresses",
      explain: [
        "A program derived address, or PDA, is an account address calculated from a list of seeds and a program ID. Seeds are bytes you choose, such as a label and a user's public key. The same seeds always give the same address, so you can find a user's account without storing its address anywhere.",
        "A PDA has no private key. Only the program it was derived from can sign for it, which lets a program control accounts such as a token vault. The derivation also returns a bump, a small number that makes the address valid.",
      ],
      example: {
        lang: "Rust",
        code: `use solana_program::pubkey::Pubkey;

let (vault_address, bump) = Pubkey::find_program_address(
    &[b"vault", user.as_ref()],
    &program_id,
);`,
        caption: "The address of a user's vault is derived from a label, the user's key and the program ID.",
      },
      keyPoints: [
        "PDAs are deterministic addresses built from seeds and a program ID.",
        "No private key exists for a PDA; only its program can sign for it.",
      ],
    },
  ],
  "eco-solana-mod-3": [
    {
      title: "Anchor project layout",
      explain: [
        "Anchor is a framework that removes much of the repetitive code in Solana programs. It checks accounts for you, handles converting data to and from bytes, and generates a client for calling your program.",
        "The anchor init command creates a workspace. Your Rust program goes under the programs folder, tests go under tests, and Anchor.toml holds settings such as which cluster to use. A cluster is a Solana network, for example localnet, devnet or mainnet. Build output and the generated interface file land in the target folder.",
      ],
      example: {
        lang: "Text",
        code: `my_project/
  Anchor.toml              workspace settings and cluster
  Cargo.toml
  programs/
    my_project/
      src/lib.rs           your program
  tests/
    my_project.ts          tests that call the program
  migrations/
  target/                  build output, IDL, program keypair`,
        caption: "The folders and files created by anchor init.",
      },
      keyPoints: [
        "Program code lives in programs, tests in tests, settings in Anchor.toml.",
        "Anchor generates account checks and a client interface for you.",
      ],
    },
    {
      title: "Building and testing with anchor build and anchor test",
      explain: [
        "The anchor build command compiles your program into the file that gets deployed. It also writes an IDL, short for interface description language: a JSON file listing the program's instructions and account types. Clients use the IDL to call your program without hand-written encoding.",
        "The anchor test command does more. It builds the program, starts a local validator, deploys the program to it, runs the tests in the tests folder and then shuts the validator down. Tests send real transactions, so they exercise the same account checks that run on a live network.",
      ],
      example: {
        lang: "Bash",
        code: `# Compile the program and generate the IDL
anchor build

# Build, start a local validator, deploy and run the tests
anchor test`,
        caption: "Two commands cover compiling and running the full test cycle.",
      },
      keyPoints: [
        "anchor build produces the program binary and its IDL.",
        "anchor test runs your tests against a temporary local validator.",
      ],
    },
    {
      title: "Using the Solana CLI and a local validator",
      explain: [
        "The Solana CLI is the command-line tool for talking to a cluster. You use it to manage keypairs, check balances, request test SOL and inspect accounts and programs.",
        "A local validator is a private Solana network on your own machine. It starts in seconds, costs nothing and resets whenever you want. Point the CLI at it, give yourself some SOL with an airdrop, and deploy and call programs as you would on a public network. Keep it running in its own terminal while you work.",
      ],
      example: {
        lang: "Bash",
        code: `# Terminal 1: start a local network
solana-test-validator

# Terminal 2: point the CLI at it and get test SOL
solana config set --url localhost
solana airdrop 2
solana balance`,
        caption: "Start a local validator, switch the CLI to it and fund your wallet.",
      },
      keyPoints: [
        "The Solana CLI manages keys, balances and deployments.",
        "A local validator is the fastest place to experiment.",
      ],
    },
    {
      title: "Deploying and the upgrade authority",
      explain: [
        "Deploying uploads your compiled program to a cluster and marks it executable. The program gets a program ID, which is its address. Deploy to devnet, the public test cluster, before mainnet.",
        "Solana programs are upgradeable by default. The upgrade authority is the key allowed to replace the code. Whoever holds it can change what the program does, so users must trust that key. Protect it, for example with a multisig, which is a wallet that needs several approvals. Or remove it to make the program permanent, knowing that cannot be undone.",
      ],
      example: {
        lang: "Bash",
        code: `# Deploy the workspace program to devnet
anchor deploy --provider.cluster devnet

# See the program's current upgrade authority
solana program show <PROGRAM_ID>

# Remove the authority for good: no more upgrades
solana program set-upgrade-authority <PROGRAM_ID> --final`,
        caption: "Deploy a program, inspect who can upgrade it, and optionally make it immutable.",
      },
      keyPoints: [
        "Programs can be upgraded by whoever holds the upgrade authority.",
        "Guard that key carefully or remove it permanently.",
      ],
    },
  ],
  "eco-solana-mod-4": [
    {
      title: "Missing signer checks",
      explain: [
        "A signer is an account whose private key signed the transaction. Passing someone's public key into an instruction proves nothing, because public keys are public. Only a signature proves that the person agreed.",
        "If an instruction changes something on behalf of an authority, such as withdrawing from a vault, the program must check that the authority signed. In Anchor you do this by giving the account the Signer type. You must also check that this signer is the authority recorded in the data, or any signer would be accepted.",
      ],
      example: {
        lang: "Rust",
        code: `#[derive(Accounts)]
pub struct Withdraw<'info> {
    // has_one checks vault.authority == authority.key()
    #[account(mut, has_one = authority)]
    pub vault: Account<'info, Vault>,

    // Signer checks that this account signed the transaction
    pub authority: Signer<'info>,
}

#[account]
pub struct Vault { pub authority: Pubkey, pub amount: u64 }`,
        caption: "The withdraw accounts require a signature from the exact authority stored in the vault.",
      },
      keyPoints: [
        "A public key in the account list is not proof of consent.",
        "Require a signature and match the signer to the stored authority.",
      ],
    },
    {
      title: "Missing owner checks",
      explain: [
        "The caller decides which accounts to pass to your program. An attacker can create their own account, fill it with bytes that look like your data format, and pass it in place of a real one.",
        "The defence is to check the account's owner. Only your program can write to accounts it owns, so data in such an account came from your code. Anchor's Account type checks the owner and the account type automatically. Raw account types skip those checks, so use them only when you verify the account by hand.",
      ],
      example: {
        lang: "Rust",
        code: `#[derive(Accounts)]
pub struct ReadConfig<'info> {
    // Safe: Anchor verifies the owner is this program
    // and that the data is really a Config account.
    pub config: Account<'info, Config>,

    // Risky: no owner or type check is performed.
    /// CHECK: verified manually in the instruction
    pub other: UncheckedAccount<'info>,
}

#[account]
pub struct Config { pub admin: Pubkey, pub fee_bps: u16 }`,
        caption: "The typed account is checked by Anchor, while the unchecked one must be verified by your own code.",
      },
      keyPoints: [
        "Attackers can pass accounts they created with fake data.",
        "Trust account data only after confirming your program owns it.",
      ],
    },
    {
      title: "Program derived address seeds that collide",
      explain: [
        "Two different things collide when they derive the same PDA. This happens if their seeds are the same bytes. For example, if a user profile and a user vault are both derived from the user's key alone, they are one address, and one can be mistaken for the other.",
        "Seeds can also collide when variable-length values are joined, since the seeds ab plus c give the same bytes as a plus bc. Start every seed list with a fixed label unique to that account type, and include every key that identifies the account. Let Anchor verify seeds and bump on each use.",
      ],
      example: {
        lang: "Rust",
        code: `#[derive(Accounts)]
pub struct UseVault<'info> {
    pub user: Signer<'info>,

    // A distinct label per account type keeps addresses apart
    #[account(seeds = [b"profile", user.key().as_ref()], bump)]
    pub profile: Account<'info, Profile>,

    #[account(mut, seeds = [b"vault", user.key().as_ref()], bump)]
    pub vault: Account<'info, Vault>,
}`,
        caption: "Different labels in the seeds give the profile and the vault separate addresses for the same user.",
      },
      keyPoints: [
        "Identical seed bytes produce the same address.",
        "Use a unique label per account type and include all identifying keys.",
      ],
    },
    {
      title: "Calling the wrong program",
      explain: [
        "Programs often call other programs, for example the token program to move tokens. This is a cross-program invocation, or CPI. The program to call is itself an account passed in by the caller.",
        "If you do not check its address, an attacker can pass their own program. Your code would then call the fake one, which may report success without moving tokens, while your program updates its records as if payment arrived. Always confirm the program ID before a CPI. Anchor's Program type does this check for well-known programs.",
      ],
      example: {
        lang: "Rust",
        code: `use anchor_spl::token::Token;

#[derive(Accounts)]
pub struct Pay<'info> {
    pub payer: Signer<'info>,

    // Anchor rejects the transaction unless this account
    // is the real token program.
    pub token_program: Program<'info, Token>,

    // Same idea for the built-in System Program.
    pub system_program: Program<'info, System>,
}`,
        caption: "Typed program accounts make Anchor verify the program ID before your code can call it.",
      },
      keyPoints: [
        "The target of a CPI is supplied by the caller and must be verified.",
        "Use typed program accounts or compare the program ID yourself.",
      ],
    },
  ],
};
