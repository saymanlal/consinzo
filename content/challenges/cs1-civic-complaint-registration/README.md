# Civic Complaint Registration

**Course:** Complete Solidity – 1  
**Track Tier:** hard  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Build a civic grievance contract where citizens file complaints and only the municipal moderator advances status (`Open` → `InReview` → `Resolved`).

## Learning Objectives
- Combine citizen creation with moderator-restricted status transitions
- Validate monotonic enum state machine transitions

## Common Mistakes
- Re-opening an already resolved complaint or letting non-moderators resolve it
