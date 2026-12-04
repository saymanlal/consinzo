# Update Stored Value

**Course:** Complete Solidity – 1  
**Track Tier:** easy  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Store a value, track the update count, and preserve the previous value whenever a new value is saved.

## Learning Objectives
- Copy current value to `previousValue` before overwriting
- Increment update counter atomically

## Common Mistakes
- Overwriting `currentValue` before assigning `previousValue = currentValue`
