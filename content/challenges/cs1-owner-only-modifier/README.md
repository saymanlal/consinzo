# Owner-Only Modifier

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Write a reusable `onlyOwner` modifier using custom errors and support safe ownership transfer.

## Learning Objectives
- Write custom errors and `modifier onlyOwner()` cleanly
- Guard against `address(0)` ownership transfer

## Common Mistakes
- Allowing transferOwnership(address(0)) leaving the contract permanently bricked
