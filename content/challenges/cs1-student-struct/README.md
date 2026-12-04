# Student Struct

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Group student ID, name, grade, and graduation flag inside a Solidity `struct` stored in a mapping.

## Learning Objectives
- Define custom `struct` records
- Update a single struct field using a `storage` pointer

## Common Mistakes
- Mutating a `memory` copy of the struct instead of `storage`, silently losing state updates
