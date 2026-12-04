# Enum Order Status

**Course:** Complete Solidity – 1  
**Track Tier:** advanced-beginner  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Model an order lifecycle state machine using Solidity `enum` (`Pending`, `Shipped`, `Delivered`, `Cancelled`).

## Learning Objectives
- Define and transition a custom `enum` cleanly
- Prevent invalid transitions after completion or cancellation

## Common Mistakes
- Allowing a cancelled order to transition to Shipped
