# Reference Notes: Mini Web3 Smart Contract Backend

- Compiler version: `solc 0.8.28`
- Entry contract: `src/MiniWeb3Backend.sol`
- Always validate inputs with `require` / custom errors before mutating state.
- Follow Checks-Effects-Interactions when transferring Ether via `.call{value: ...}("")`.
