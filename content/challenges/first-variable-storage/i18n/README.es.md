# Guarda y actualiza tu primera variable

Una **variable de estado** son datos que viven de forma permanente en el almacenamiento de un contrato. A diferencia de una variable local dentro de una función, que desaparece en cuanto la función termina, una variable de estado persiste entre transacciones.

## Lo que vas a construir

Implementa `NumberBox` en `src/NumberBox.sol`:

1. `constructor(uint256 initialValue)` — guarda `initialValue` en `storedValue`.
2. `getNumber() external view returns (uint256)` — devuelve el `storedValue` actual.
3. `setNumber(uint256 nextValue) external` — actualiza `storedValue` a `nextValue` y emite `NumberUpdated(nextValue)`.
4. `clear() external` — restablece `storedValue` a `0` y emite `NumberUpdated(0)`.
