# Student Marks Array

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Store 5 subject marks in a fixed-size array `uint256[5]` and calculate total and integer average marks.

## Learning Objectives
- Use fixed arrays `uint256[5]` cleanly
- Bounds-check index updates and compute totals

## Common Mistakes
- Allowing subject index >= 5 causing array out-of-bounds panic without clear check
