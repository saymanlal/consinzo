# Owner Constructor

**Course:** Complete Solidity – 1  
**Track Tier:** easy  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Assign the deployer as contract `owner` inside the constructor and allow only the owner to update the greeting message.

## Learning Objectives
- Set `owner = msg.sender` in constructor
- Restrict admin writes to `msg.sender == owner`

## Common Mistakes
- Checking `tx.origin == owner` instead of `msg.sender == owner`
