# Basic ERC-20 Token

**Course:** Complete Solidity – 1  
**Track Tier:** hard  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Build a clean ERC-20 fungible token implementing metadata, owner minting, `transfer`, `approve`, and `transferFrom` allowance checks.

## Learning Objectives
- Implement standard ERC-20 state (`balanceOf`, `allowance`, `totalSupply`)
- Guard against zero-address transfers and insufficient allowances

## Common Mistakes
- Not deducting allowance in `transferFrom`
- Allowing anyone to call `mint`
