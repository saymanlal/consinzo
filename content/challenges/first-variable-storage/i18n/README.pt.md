# Armazene e atualize sua primeira variável

Uma **variável de estado** é um dado que vive permanentemente no armazenamento de um contrato. Diferente de uma variável local dentro de uma função — que desaparece assim que a função termina —, uma variável de estado persiste entre transações.

## O que você vai construir

Implemente `NumberBox` em `src/NumberBox.sol`:

1. `constructor(uint256 initialValue)` — armazena `initialValue` em `storedValue`.
2. `getNumber() external view returns (uint256)` — retorna o `storedValue` atual.
3. `setNumber(uint256 nextValue) external` — atualiza `storedValue` para `nextValue` e emite `NumberUpdated(nextValue)`.
4. `clear() external` — redefine `storedValue` para `0` e emite `NumberUpdated(0)`.
