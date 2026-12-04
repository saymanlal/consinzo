# View Function

**Course:** Complete Solidity – 1  
**Track Tier:** advanced-beginner  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Write `view` helper functions that inspect contract state and compute derived fee/total values without mutating storage.

## Learning Objectives
- Read state in `view` getters without mutating storage
- Compute basis-points fee cleanly

## Common Mistakes
- Trying to assign state variables inside a `view` function
- Dividing before multiplying (`amount / 10000 * feeBps`) causing precision truncation
