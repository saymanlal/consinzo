# Wallet Balance Mapping

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Track internal token ledger balances per wallet address with mint, transfer, and balance inspection.

## Learning Objectives
- Maintain per-address balances cleanly
- Validate sufficient balance and non-zero recipient before transfer

## Common Mistakes
- Allowing transfers exceeding `balances[msg.sender]` or burning to `address(0)`
