# Reference Notes: Basic ERC-20 Token

- Compiler version: `solc 0.8.28`
- Entry contract: `src/StarterERC20.sol`
- Always validate inputs with `require` / custom errors before mutating state.
- Follow Checks-Effects-Interactions when transferring Ether via `.call{value: ...}("")`.
