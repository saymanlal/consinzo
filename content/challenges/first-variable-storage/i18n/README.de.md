# Speichere und ändere deine erste Variable

Eine **Zustandsvariable** ist ein Datenwert, der dauerhaft im Speicher eines Contracts liegt. Anders als eine lokale Variable innerhalb einer Funktion – die verschwindet, sobald die Funktion endet – bleibt eine Zustandsvariable über Transaktionen hinweg erhalten.

## Was du baust

Implementiere `NumberBox` in `src/NumberBox.sol`:

1. `constructor(uint256 initialValue)` — speichert `initialValue` in `storedValue`.
2. `getNumber() external view returns (uint256)` — gibt den aktuellen Wert von `storedValue` zurück.
3. `setNumber(uint256 nextValue) external` — setzt `storedValue` auf `nextValue` und löst `NumberUpdated(nextValue)` aus.
4. `clear() external` — setzt `storedValue` auf `0` zurück und löst `NumberUpdated(0)` aus.
