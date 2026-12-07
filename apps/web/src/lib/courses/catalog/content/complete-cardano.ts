import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "eco-cardano-mod-1": [
    {
      title: "UTXOs instead of account balances",
      explain: [
        "Many blockchains keep one balance per account. Cardano does not. It tracks UTXOs, short for unspent transaction outputs. A UTXO is like a banknote: a fixed amount of value sitting at an address.",
        "A transaction takes whole UTXOs as inputs and creates new UTXOs as outputs. The inputs are used up completely. If you spend less than an input holds, you send the rest back to yourself as a change output.",
        "Your balance is simply the sum of all UTXOs at your addresses. Cardano's version is called extended UTXO because outputs can also carry data and be locked by scripts.",
      ],
      example: {
        lang: "Text",
        code: `Alice holds:  UTXO A = 10 ADA,  UTXO B = 5 ADA

Transaction
  input:    UTXO A (10 ADA)
  outputs:  7.0 ADA to Bob
            2.8 ADA back to Alice (change)
  fee:      0.2 ADA

Afterwards Alice holds: UTXO B = 5 ADA, new UTXO = 2.8 ADA`,
        caption: "A payment that spends one whole UTXO and creates a payment output and a change output.",
      },
      keyPoints: [
        "A UTXO is a fixed amount of value at an address.",
        "Transactions consume whole UTXOs and create new ones.",
        "A balance is the sum of the UTXOs you can spend.",
      ],
    },
    {
      title: "Validators: scripts that say yes or no",
      explain: [
        "A UTXO can be locked by a script instead of a normal key. Such a script is called a validator. When a transaction tries to spend that UTXO, the network runs the validator.",
        "The validator looks at the proposed transaction and answers yes or no. If it returns true, the UTXO may be spent. If it returns false or fails, the whole transaction is invalid.",
        "A validator does not hold a balance, send funds or change anything. It is only a rule. All the action is in the transaction, which someone builds off-chain. Aiken is a popular language for writing validators.",
      ],
      example: {
        lang: "Aiken",
        code: `use aiken/collection/list
use aiken/crypto.{VerificationKeyHash}
use cardano/transaction.{OutputReference, Transaction}

validator owner_only(owner: VerificationKeyHash) {
  spend(_datum: Option<Data>, _redeemer: Data, _ref: OutputReference, self: Transaction) {
    list.has(self.extra_signatories, owner)
  }
}`,
        caption: "A validator that lets a UTXO be spent only when the transaction is signed by the owner.",
      },
      keyPoints: [
        "A validator is a script that locks a UTXO.",
        "It only approves or rejects a transaction that tries to spend that UTXO.",
        "It never acts on its own and holds no state itself.",
      ],
    },
    {
      title: "Datum, redeemer and script context",
      explain: [
        "A spending validator receives three pieces of information. The datum is data attached to the locked UTXO when it was created, such as an owner or a deadline. It is the state the script works with.",
        "The redeemer is data supplied by whoever is spending the UTXO. It usually says which action they want, for example Claim or Cancel, plus any arguments.",
        "The script context describes the transaction being checked: its inputs, outputs, signatures, minted tokens and valid time range. The validator combines all three to decide. In current Aiken the context is passed as the transaction itself plus a reference to the input being spent.",
      ],
      example: {
        lang: "Aiken",
        code: `pub type Datum {
  owner: VerificationKeyHash,
  deadline: Int,
}

pub type Redeemer {
  Claim
  Cancel
}`,
        caption: "Typical datum and redeemer types: stored facts about the UTXO and the action a spender asks for.",
      },
      keyPoints: [
        "Datum: data stored with the locked UTXO.",
        "Redeemer: data given by the spender to say what they want to do.",
        "Script context: the full transaction the validator must judge.",
      ],
    },
    {
      title: "ADA and lovelace",
      explain: [
        "ADA is Cardano's own currency. It pays transaction fees and is used for staking, which is how the network chooses who produces blocks.",
        "On-chain, amounts are never written as fractions. They are whole numbers of lovelace, the smallest unit. One ADA is 1,000,000 lovelace. Scripts and transaction builders always work in lovelace.",
        "Cardano also supports native tokens. These are other assets that travel in UTXOs next to ADA without needing a token contract to track balances. Every output must still contain some ADA.",
      ],
      example: {
        lang: "Text",
        code: `1 ADA     = 1,000,000 lovelace
2.5 ADA   = 2,500,000 lovelace
0.17 ADA  =   170,000 lovelace`,
        caption: "Converting between ADA and lovelace, the unit used in transactions and scripts.",
      },
      keyPoints: [
        "ADA pays fees and is used for staking.",
        "1 ADA equals 1,000,000 lovelace, and on-chain amounts are whole lovelace.",
        "Native tokens sit in UTXOs alongside ADA.",
      ],
    },
  ],
  "eco-cardano-mod-2": [
    {
      title: "Keeping state in a datum",
      explain: [
        "A validator has no storage of its own. If an application needs to remember something, such as a counter, a price or who has voted, that information is placed in the datum of a UTXO locked by the script.",
        "The datum is ordinary structured data. You define its type in your code. An inline datum is stored directly in the output, so anyone reading the chain can see the current state.",
        "This means the state of an app is spread over one or more UTXOs at the script address. Reading the state is done off-chain by looking up those UTXOs and decoding their datums.",
      ],
      example: {
        lang: "Aiken",
        code: `pub type CounterDatum {
  owner: VerificationKeyHash,
  count: Int,
}`,
        caption: "A datum type that holds the state of a simple counter app.",
      },
      keyPoints: [
        "Validators are stateless; state lives in the datum of a UTXO.",
        "Inline datums store the data directly in the output.",
        "Apps read state off-chain by finding UTXOs at the script address.",
      ],
    },
    {
      title: "Updating state by spending and recreating an output",
      explain: [
        "A UTXO can never be edited. To change state, a transaction spends the UTXO that holds the old datum and creates a new output at the same script address with the new datum.",
        "The validator runs when the old UTXO is spent. Its job is to check that the new output is a correct next step: the right address, the right value and a datum that follows the rules.",
        "One consequence is contention. A UTXO can be spent only once, so if two users try to update the same state UTXO at the same time, only one transaction succeeds. Designs often split state over several UTXOs to avoid this.",
      ],
      example: {
        lang: "Text",
        code: `Before:  UTXO at script address   datum { count: 4 }   2 ADA

Transaction
  input:   that UTXO, redeemer = Increment
  output:  new UTXO at the same script address
           datum { count: 5 }   2 ADA

After:   the old UTXO is gone, the new one holds the state`,
        caption: "A counter update: the old state UTXO is spent and a new one is created with the next value.",
      },
      keyPoints: [
        "State changes by spending one UTXO and creating a new one.",
        "The validator checks that the new output continues the state correctly.",
        "Only one transaction can spend a given state UTXO.",
      ],
    },
    {
      title: "Building transactions off-chain",
      explain: [
        "On Cardano the on-chain script only checks. Someone must build the full transaction first: choose the inputs, write the outputs with their datums, attach redeemers and set the fee. This off-chain code is a large part of any app.",
        "It usually runs in a web app or a backend, using a library such as Lucid Evolution or Mesh for TypeScript. The library selects UTXOs from the wallet, balances the transaction and works out the fee.",
        "The user's wallet then signs the finished transaction and submits it. Because the builder and the validator must agree exactly, they are developed and tested together.",
      ],
      example: {
        lang: "TypeScript",
        code: `const tx = await lucid
  .newTx()
  .pay.ToAddress(recipient, { lovelace: 5_000_000n })
  .complete();

const signed = await tx.sign.withWallet().complete();
const txHash = await signed.submit();`,
        caption: "Building, signing and submitting a simple payment of 5 ADA with Lucid Evolution.",
      },
      keyPoints: [
        "Off-chain code builds the transaction; on-chain code only validates it.",
        "Libraries handle input selection, balancing and fee calculation.",
        "The wallet signs and submits the finished transaction.",
      ],
    },
    {
      title: "Predictable fees and minimum ADA",
      explain: [
        "Cardano transactions are deterministic. A transaction depends only on its own inputs, so you can run its scripts on your machine and know before sending whether it will pass and exactly what it costs.",
        "The fee is based on the size of the transaction in bytes plus the memory and computation steps its scripts use. There is no bidding. A transaction with scripts also names collateral: ADA that is taken only if a script unexpectedly fails on-chain.",
        "Every output must also hold a minimum amount of ADA that grows with the output's size. This stops the chain filling up with tiny outputs. Outputs with tokens or large datums need more.",
      ],
      keyPoints: [
        "You can know a transaction's result and fee before submitting it.",
        "Fees depend on transaction size and script resource use.",
        "Each output must carry a minimum amount of ADA based on its size.",
      ],
    },
  ],
  "eco-cardano-mod-3": [
    {
      title: "Starting an Aiken project",
      explain: [
        "Aiken is a language and toolchain made for Cardano validators. One command line tool creates projects, checks types, runs tests and builds the compiled scripts.",
        "A new project contains an aiken.toml file with the project name and dependencies, a validators folder for your scripts and a lib folder for shared functions and types. The standard library is added as a dependency for you.",
        "Aiken is only for the on-chain part. You will still write off-chain code in another language to build the transactions that use your validators.",
      ],
      example: {
        lang: "Bash",
        code: `aiken new my-org/counter
cd counter

# project layout
#   aiken.toml     project name and dependencies
#   validators/    validator scripts
#   lib/           shared functions and types

aiken check`,
        caption: "Creating an Aiken project and running the type checker and tests.",
      },
      keyPoints: [
        "Aiken provides one tool to create, check, test and build validators.",
        "Validators go in the validators folder and shared code in lib.",
        "Off-chain transaction building is written separately.",
      ],
    },
    {
      title: "Writing tests and running aiken check",
      explain: [
        "Aiken has testing built into the language. A test is written with the test keyword next to your code. It passes if its body evaluates to true.",
        "You can test small helper functions directly. You can also call a validator like a normal function with a datum, a redeemer and a hand-built transaction, and check that it accepts good cases and rejects bad ones. Adding fail after the name marks a test that is expected to fail.",
        "Run aiken check to type-check the project and run all tests. The report shows the memory and CPU units each test used, which helps you estimate on-chain cost.",
      ],
      example: {
        lang: "Aiken",
        code: `fn next_count(current: Int) -> Int {
  current + 1
}

test next_count_adds_one() {
  next_count(4) == 5
}

test next_count_is_not_double() fail {
  next_count(4) == 8
}`,
        caption: "Two tests for a helper function: one that must pass and one that is expected to fail.",
      },
      keyPoints: [
        "Tests use the test keyword and pass when they return true.",
        "Validators can be called in tests like ordinary functions.",
        "aiken check runs the type checker and all tests and reports resource use.",
      ],
    },
    {
      title: "Building the compiled script",
      explain: [
        "Validators run on-chain as Plutus scripts, a compact low-level format. The command aiken build compiles your validators into that format.",
        "The result is written to a file called plutus.json, known as the blueprint. For each validator it contains the compiled code, its hash, and a description of the datum and redeemer types it expects.",
        "Off-chain libraries read the blueprint to load the script and attach it to transactions. If a validator takes parameters, such as an owner key, they are applied to the script before use, which produces a new script with its own hash.",
      ],
      example: {
        lang: "Bash",
        code: `aiken build

# output: plutus.json (the blueprint)
#   validators[].title         name of each validator
#   validators[].compiledCode  the script, hex encoded
#   validators[].hash          the script hash`,
        caption: "Building the project and the main fields found in the generated blueprint file.",
      },
      keyPoints: [
        "aiken build compiles validators into on-chain Plutus scripts.",
        "plutus.json holds the compiled code, hashes and type descriptions.",
        "Off-chain code loads scripts from this blueprint.",
      ],
    },
    {
      title: "Script hashes and script addresses",
      explain: [
        "Every compiled script has a hash, a short fingerprint of its exact code. A script address is built from that hash. Sending funds to that address locks them under the script.",
        "This means there is no separate deployment step that assigns an address. The address exists as soon as the code does. Anyone with the same compiled script can calculate the same address.",
        "Change one character of the validator or one parameter and the hash changes, giving a different address. Funds at the old address stay under the old rules. Testnet addresses start with addr_test and mainnet addresses with addr.",
      ],
      example: {
        lang: "Bash",
        code: `aiken build

# print the address of the project's validator (testnet by default)
aiken blueprint address`,
        caption: "Deriving the script address from the compiled validator in the blueprint.",
      },
      keyPoints: [
        "A script address is derived from the hash of the compiled script.",
        "The same code always gives the same address.",
        "Any change to the script or its parameters gives a new address.",
      ],
    },
  ],
  "eco-cardano-mod-4": [
    {
      title: "Double satisfaction",
      explain: [
        "A transaction can spend several script UTXOs at once. The validator runs once for each of them, and each run sees the same full transaction.",
        "Suppose a validator says: this UTXO may be spent if the transaction pays 10 ADA to the seller. An attacker spends two such UTXOs in one transaction and includes a single 10 ADA payment. Both runs see that payment and both approve. The seller is paid once for two items.",
        "To prevent this, tie each required payment to one specific input. A common way is to require the payment output to carry a datum containing the reference of the input it pays for.",
      ],
      example: {
        lang: "Text",
        code: `Rule in validator: "an output pays 10 ADA to the seller"

Transaction
  inputs:   listing UTXO 1   -> validator sees the 10 ADA output: OK
            listing UTXO 2   -> validator sees the same output:   OK
  outputs:  10 ADA to seller (only one payment)

Result: two items taken, one payment made`,
        caption: "One payment output satisfying the checks of two separate script inputs.",
      },
      keyPoints: [
        "Each script input is validated separately but sees the same outputs.",
        "A single output can wrongly satisfy several inputs.",
        "Link every expected payment to exactly one input.",
      ],
    },
    {
      title: "Forgetting to check the continuing output",
      explain: [
        "When state is updated, the new output that carries the state forward is called the continuing output. The validator approves spending the old UTXO, so it is the only thing that can enforce what the new one looks like.",
        "If the validator checks only who signed, the spender can create any output they like, or none. They could send the funds to their own address, change the owner in the datum, or drop tokens from the value.",
        "Check all of it: the output goes back to the same script address, the value is what it should be, and each datum field is either unchanged or updated by the rules.",
      ],
      example: {
        lang: "Aiken",
        code: `expect [next_output] =
  list.filter(self.outputs, fn(output) { output.address == own_address })
expect InlineDatum(raw) = next_output.datum
expect next: CounterDatum = raw

next.owner == old.owner && next.count == old.count + 1 && next_output.value == own_value`,
        caption: "Checks inside a validator that exactly one output returns to the script with the right datum and the same value.",
      },
      keyPoints: [
        "The validator must check the new state output, not only the spender.",
        "Verify the address, the value and every datum field.",
        "Require exactly one continuing output so state cannot be split or dropped.",
      ],
    },
    {
      title: "Minting policies that allow too much",
      explain: [
        "Native tokens are created and destroyed under a minting policy. This is a script that runs whenever a transaction mints or burns tokens with that policy's ID. If it returns true, the minting is allowed.",
        "A weak policy is a serious bug. If it only checks a signature, the signer can mint forever. If it checks that one token name is minted correctly but ignores others, an attacker can mint extra tokens under different names in the same transaction.",
        "A good policy checks the exact names and amounts being minted. For a fixed supply or an NFT, it also requires spending one specific UTXO, which can happen only once.",
      ],
      example: {
        lang: "Aiken",
        code: `validator one_shot(utxo_ref: OutputReference, name: AssetName) {
  mint(_redeemer: Data, policy_id: PolicyId, self: Transaction) {
    let spends_ref =
      list.any(self.inputs, fn(input) { input.output_reference == utxo_ref })
    let minted = assets.tokens(self.mint, policy_id)

    spends_ref && minted == dict.from_pairs([Pair(name, 1)])
  }
}`,
        caption: "A policy that allows minting exactly one token with one name, and only in the transaction that spends a chosen UTXO.",
      },
      keyPoints: [
        "A minting policy decides when tokens may be minted or burned.",
        "Check the exact token names and amounts, not just one of them.",
        "Requiring a specific UTXO to be spent makes minting possible only once.",
      ],
    },
    {
      title: "Checking the whole transaction, not one input",
      explain: [
        "A validator runs because one particular input is being spent, so it is natural to think only about that input. But the transaction may contain other inputs, other outputs, minted tokens and withdrawals that change the result.",
        "An attacker builds the transaction, so they choose everything in it. They can add a second input from the same script or mint a fake copy of a token your logic trusts.",
        "For every rule, ask what else could be in the transaction. Count how many inputs come from your script, check the mint field, and identify trusted UTXOs by a unique token instead of by address alone.",
      ],
      example: {
        lang: "Aiken",
        code: `let script_inputs =
  list.filter(
    self.inputs,
    fn(input) { input.output.address.payment_credential == own_credential },
  )

list.length(script_inputs) == 1`,
        caption: "A check that the transaction spends only one UTXO from this script.",
      },
      keyPoints: [
        "The attacker controls every part of the transaction.",
        "Look at all inputs, outputs and minted tokens, not just your own input.",
        "Limiting the number of script inputs removes many attacks.",
      ],
    },
  ],
};
