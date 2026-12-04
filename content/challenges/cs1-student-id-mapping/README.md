# Student ID Mapping

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Assign unique numeric roll IDs to student names using `mapping(uint256 => string)` with duplicate-ID protection.

## Learning Objectives
- Use `mapping(uint256 => string)` cleanly
- Prevent overwriting existing student IDs accidentally

## Common Mistakes
- Allowing duplicate ID registration without checking if the slot is already occupied
