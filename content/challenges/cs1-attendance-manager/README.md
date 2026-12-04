# Attendance Manager

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Use nested mappings `mapping(uint256 => mapping(address => bool))` to record and prevent duplicate session check-ins.

## Learning Objectives
- Store per-session per-student boolean state in nested mappings
- Track headcount per session without duplicate counting

## Common Mistakes
- Incrementing `sessionCount` when the same student checks in twice
