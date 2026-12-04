# Receive Ether

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Handle direct plain Ether transfers via `receive() external payable` and unknown selector calls via `fallback() external payable`.

## Learning Objectives
- Differentiate when `receive()` vs `fallback()` triggers
- Track received ETH sums accurately

## Common Mistakes
- Marking `receive()` without `external payable` or omitting `receive()`
