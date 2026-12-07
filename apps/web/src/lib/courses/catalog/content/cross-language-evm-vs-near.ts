import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-xlang-state": [
    {
      title: "State storage: 256-bit slots vs NEAR key-value trie",
      explain: [
        "On the EVM, the virtual machine that runs Solidity, each contract has a huge array of storage slots. Every slot holds 32 bytes, which is 256 bits. The compiler assigns each state variable a slot number, and you pay gas per slot you read or write.",
        "A NEAR contract has a key-value store instead: byte keys mapped to byte values, kept in a tree called a trie. With near-sdk-js, the fields of your contract class are serialized and saved together, while collections such as LookupMap store each entry under its own key built from a prefix. NEAR also makes the account lock some NEAR tokens for the bytes it stores.",
      ],
      example: {
        lang: "TypeScript",
        code: `import { NearBindgen, LookupMap, call, view } from "near-sdk-js";
// Solidity equivalent:
//   uint256 public count;                       // slot 0
//   mapping(address => string) public labels;   // slot 1, entries hashed

@NearBindgen({})
class Registry {
  count: number = 0;                    // saved with the contract's main state
  labels = new LookupMap<string>("l");  // each entry saved under prefix "l" + key
  @call({})
  increment(): void { this.count += 1; }
  @view({})
  get_count(): number { return this.count; }
}`,
        caption: "The same two pieces of state, written for NEAR with the Solidity layout shown in comments.",
      },
      keyPoints: [
        "The EVM stores data in numbered 32-byte slots chosen by the compiler.",
        "NEAR stores byte keys and values; collections use a key prefix per entry.",
        "EVM storage is paid in gas per write; NEAR also locks tokens for bytes stored.",
      ],
    },
    {
      title: "Auth: `msg.sender` vs `near.predecessorAccountId()`",
      explain: [
        "Auth is short for authorization: deciding whether the caller may run a function. In Solidity the direct caller is msg.sender. In a NEAR contract it is the predecessor account. Both name whoever called this contract directly, and both are the right value for permission checks.",
        "Each chain also exposes the account that started the whole transaction: tx.origin on the EVM and the signer on NEAR. Neither is safe for permission checks, because a malicious contract in the middle keeps that value unchanged. One real difference remains: an EVM call chain runs inside one transaction, while NEAR calls between contracts run as separate steps over several blocks.",
      ],
      example: {
        lang: "Text",
        code: `// Solidity
function setFee(uint256 newFee) external {
    if (msg.sender != owner) revert NotOwner();
    fee = newFee;
}

// NEAR (near-sdk-js)
@call({})
set_fee({ new_fee }: { new_fee: number }): void {
  if (near.predecessorAccountId() !== this.owner) {
    throw new Error("Not the owner");
  }
  this.fee = new_fee;
}`,
        caption: "The same owner-only setter on both chains, each checking the direct caller.",
      },
      keyPoints: [
        "msg.sender and the NEAR predecessor both mean the direct caller.",
        "tx.origin and the NEAR signer mean the original signer; do not use them for auth.",
        "EVM calls are synchronous; NEAR cross-contract calls are asynchronous.",
      ],
    },
  ],
};
