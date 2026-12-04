# Basic Bank Account

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Create a personal Ether savings contract tracking deposits, balance queries, and full/partial withdrawals.

## Learning Objectives
- Accept Ether via payable deposit()
- Track user balances accurately and enforce Checks-Effects-Interactions on withdraw

## Common Mistakes
- Updating `balances[msg.sender]` AFTER making the external Ether `.call`
