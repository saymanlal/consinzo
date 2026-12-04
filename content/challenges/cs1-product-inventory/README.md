# Product Inventory

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Manage SKU structs with name, price, and stock count, plus restock and purchase stock-deduction logic.

## Learning Objectives
- Combine struct fields with stock deduction validation
- Prevent buying more units than available stock

## Common Mistakes
- Mutating stock without checking `qty > 0 && p.stock >= qty`
