# Reference Notes: Crowdfunding Platform

- Compiler version: `solc 0.8.28`
- Entry contract: `src/CrowdfundingPlatform.sol`
- Always validate inputs with `require` / custom errors before mutating state.
- Follow Checks-Effects-Interactions when transferring Ether via `.call{value: ...}("")`.
