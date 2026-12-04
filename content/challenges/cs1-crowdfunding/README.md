# Crowdfunding

**Course:** Complete Solidity – 1  
**Track Tier:** medium  
**Compiler:** Solidity `0.8.28` (`ethereum-evm`)

## Overview

Build a deadline-and-goal crowdfunding contract where creator claims if goal met after deadline, or backers refund if missed.

## Learning Objectives
- Enforce goal & block.timestamp deadline cleanly
- Support safe claim and backer refund flows

## Common Mistakes
- Allowing creator claim before deadline or before goal is reached
- Double refunding backers
