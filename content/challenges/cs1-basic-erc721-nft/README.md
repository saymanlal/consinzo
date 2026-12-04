# Basic ERC-721 NFT

**Course:** Complete Solidity – 1  
**Track Tier:** hard  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Implement a core ERC-721 NFT contract with owner minting, `ownerOf`, `balanceOf`, `approve`, and authorized `transferFrom`.

## Learning Objectives
- Maintain NFT ownership and approval mappings accurately
- Clear token approval upon transfer

## Common Mistakes
- Forgetting to reset `getApproved[tokenId] = address(0)` on transfer
- Querying ownerOf for nonexistent tokens without reverting
