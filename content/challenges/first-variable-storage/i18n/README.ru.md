# Сохраните и обновите свою первую переменную

**Переменная состояния** — это данные, которые постоянно находятся в хранилище контракта. В отличие от локальной переменной внутри функции, которая исчезает сразу после завершения функции, переменная состояния сохраняется между транзакциями.

## Что вы создадите

Реализуйте `NumberBox` в файле `src/NumberBox.sol`:

1. `constructor(uint256 initialValue)` — сохраняет `initialValue` в `storedValue`.
2. `getNumber() external view returns (uint256)` — возвращает текущее значение `storedValue`.
3. `setNumber(uint256 nextValue) external` — обновляет `storedValue` значением `nextValue` и генерирует `NumberUpdated(nextValue)`.
4. `clear() external` — сбрасывает `storedValue` в `0` и генерирует `NumberUpdated(0)`.
