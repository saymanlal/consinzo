# Public and Private Variables

**Course:** Complete Solidity – 1  
**Track Tier:** easy  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Contrast automatic getters generated for `public` variables against controlled access for `private` state variables.

## Learning Objectives
- Use `public` for auto-generated external getter
- Protect `private` variable with explicit setter/getter

## Common Mistakes
- Assuming `private` hides data on the public blockchain ledger (only prevents direct contract inheritance/call access)
