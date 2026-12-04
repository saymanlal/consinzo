# Employee Records

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Store employee structs indexed by address, plus salary updates restricted to HR admin and active roster count.

## Learning Objectives
- Protect HR actions behind `onlyAdmin`
- Combine mapping + active employee tracking

## Common Mistakes
- Forgetting to decrement activeCount when offboarding an employee
