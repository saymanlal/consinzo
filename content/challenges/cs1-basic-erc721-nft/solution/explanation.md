# Solution Walkthrough: Basic ERC-721 NFT

The reference implementation in `src/StarterERC721.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `msg.sender == currentOwner || msg.sender == getApproved[tokenId]` in `transferFrom`.
