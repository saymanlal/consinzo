import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-sol-tokens": [
    {
      title: "Mappings, allowances, and transferFrom invariants",
      explain: [
        "ERC-20 is the standard interface for fungible tokens, where every unit is the same. A token contract keeps balances in a mapping, a lookup table from address to amount. A second, nested mapping holds allowances: how much each spender may move on behalf of each owner.",
        "The owner sets an allowance with approve. The spender then calls transferFrom to move tokens. An invariant is a rule that must always hold. Here there are three: the spender never moves more than the allowance, the owner never sends more than their balance, and the total supply does not change during a transfer.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => uint256) public balanceOf;
mapping(address => mapping(address => uint256)) public allowance;

function transferFrom(address from, address to, uint256 amount) external returns (bool) {
    uint256 allowed = allowance[from][msg.sender];
    if (allowed < amount) revert InsufficientAllowance();
    if (balanceOf[from] < amount) revert InsufficientBalance();

    allowance[from][msg.sender] = allowed - amount;
    balanceOf[from] -= amount;
    balanceOf[to] += amount;
    emit Transfer(from, to, amount);
    return true;
}`,
        caption: "The allowance and the sender's balance are both checked and reduced before tokens move.",
      },
      keyPoints: [
        "Balances and allowances are stored in mappings.",
        "transferFrom must reduce the allowance by the amount moved.",
        "A transfer moves tokens between accounts and never changes total supply.",
      ],
    },
    {
      title: "Two-step ownership transfers vs single-step renounce risks",
      explain: [
        "Many contracts have an owner, an address allowed to call admin functions. A single-step transfer sets the new owner at once. If the address is mistyped, or belongs to a contract that cannot send transactions, admin control is lost for good. Renouncing ownership, which sets the owner to the zero address, is just as final.",
        "A two-step transfer is safer. The current owner first names a pending owner. Nothing changes until that address calls an accept function itself. This proves the new owner can really sign transactions. Until then the old owner stays in charge and can correct a mistake.",
      ],
      example: {
        lang: "Solidity",
        code: `address public owner;
address public pendingOwner;

function transferOwnership(address newOwner) external {
    if (msg.sender != owner) revert NotOwner();
    pendingOwner = newOwner;
}

function acceptOwnership() external {
    if (msg.sender != pendingOwner) revert NotPendingOwner();
    owner = pendingOwner;
    pendingOwner = address(0);
}`,
        caption: "Ownership only moves after the new owner calls acceptOwnership from their own address.",
      },
      keyPoints: [
        "A single-step transfer to a wrong address locks admin functions forever.",
        "Two-step transfer makes the new owner prove control before taking over.",
        "Clear the pending owner once the transfer completes.",
      ],
    },
    {
      title: "NFT ownership and royalty interfaces",
      explain: [
        "ERC-721 is the standard for non-fungible tokens (NFTs), where each token has a unique id and exactly one owner. The contract stores a mapping from token id to owner, and ownerOf returns it. Transfers must come from the owner or from an address the owner approved.",
        "ERC-2981 is a small add-on standard for royalties, a share of each sale paid to the creator. It defines one function, royaltyInfo, which takes a token id and a sale price and returns who should be paid and how much. The contract only reports this number. It is up to each marketplace to read it and pay.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(uint256 => address) private owners;
address public royaltyReceiver;
uint96 public royaltyBps = 500; // 500 basis points = 5%

function ownerOf(uint256 tokenId) public view returns (address owner) {
    owner = owners[tokenId];
    if (owner == address(0)) revert TokenDoesNotExist();
}

function royaltyInfo(uint256, uint256 salePrice)
    external view returns (address receiver, uint256 amount)
{
    return (royaltyReceiver, (salePrice * royaltyBps) / 10_000);
}`,
        caption: "ownerOf reports the holder of a token and royaltyInfo reports a 5% royalty on any sale price.",
      },
      keyPoints: [
        "Each ERC-721 token id has exactly one owner.",
        "ERC-2981 reports the royalty receiver and amount for a given sale price.",
        "Royalties are not enforced by the token; marketplaces choose to honor them.",
      ],
    },
  ],
  "mod-sol-infra": [
    {
      title: "Leaf double-hashing to prevent second-preimage attacks",
      explain: [
        "A Merkle tree lets a contract store one 32-byte root that stands for a huge list, such as every address in an airdrop. Each list entry is hashed into a leaf, pairs of hashes are hashed together, and so on up to the root. A user proves membership with a short proof, a list of sibling hashes.",
        "There is a trap. An inner node is the hash of two 32-byte values, 64 bytes. If leaves are also built from 64 bytes of data, an attacker can present an inner node as if it were a leaf. Hashing the leaf data twice makes leaves and inner nodes impossible to confuse.",
      ],
      example: {
        lang: "Solidity",
        code: `import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

function claim(uint256 amount, bytes32[] calldata proof) external {
    if (claimed[msg.sender]) revert AlreadyClaimed();

    bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender, amount))));
    if (!MerkleProof.verify(proof, merkleRoot, leaf)) revert InvalidProof();

    claimed[msg.sender] = true;
    token.transfer(msg.sender, amount);
}`,
        caption: "The leaf is hashed twice, checked against the stored root, and each address can claim only once.",
      },
      keyPoints: [
        "A Merkle root commits to a whole list using one stored hash.",
        "Double-hash leaves so an inner node can never pass as a leaf.",
        "Record each claim so a valid proof cannot be used twice.",
      ],
    },
    {
      title: "Threshold approval counting without duplicate votes",
      explain: [
        "A multisig is a contract controlled by several signers. An action runs only after a set number of them, the threshold, have approved it. For example, 2 of 3 signers must agree before funds move. This removes the risk of one lost or stolen key.",
        "The contract must count each signer once. Keeping only a counter is not enough, because one signer could approve again and again. Store a nested mapping from proposal id to signer to a true or false flag, and revert if the flag is already set. Also mark a proposal as executed so it cannot run twice.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => bool) public isSigner;
mapping(uint256 => mapping(address => bool)) public approved;
mapping(uint256 => uint256) public approvalCount;

function approve(uint256 proposalId) external {
    if (!isSigner[msg.sender]) revert NotSigner();
    if (approved[proposalId][msg.sender]) revert AlreadyApproved();

    approved[proposalId][msg.sender] = true;
    approvalCount[proposalId] += 1;
}`,
        caption: "A signer's second approval of the same proposal reverts, so each signer counts once.",
      },
      keyPoints: [
        "A multisig needs M approvals out of N signers before acting.",
        "Track approvals per proposal and per signer, not only a total.",
        "Mark proposals as executed to stop them running twice.",
      ],
    },
  ],
};
