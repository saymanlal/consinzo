# Subtraction

**Course:** Complete Solidity – 1  
**Track Tier:** easy  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Write safe subtraction and absolute difference helpers in Solidity handling underflow guards explicitly.

## Learning Objectives
- Guard unsigned subtraction with explicit require
- Compute absolute difference cleanly

## Common Mistakes
- Subtracting larger b from smaller a in `absDiff` causing Panic(0x11)
