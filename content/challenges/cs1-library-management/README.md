# Library Management

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Build an on-chain book registry tracking availability, borrower address, borrow, and borrower-only return.

## Learning Objectives
- Combine struct fields with borrower ownership rules
- Prevent returning or double-borrowing books cleanly

## Common Mistakes
- Letting someone other than `book.borrower` return the book
