# Safe Ether Transfer

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Forward Ether safely using `.call{value: amount}("")`, zero-address validation, return status checking, and reentrancy lock.

## Learning Objectives
- Use `call{value: ...}("")` and check returned boolean `ok`
- Protect deposits/withdrawals with nonReentrant lock

## Common Mistakes
- Using `.transfer()` with hardcoded 2300 gas or ignoring return value of `.send()`
