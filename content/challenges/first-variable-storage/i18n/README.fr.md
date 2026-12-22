# Stockez et mettez à jour votre première variable

Une **variable d'état** est une donnée qui réside de façon permanente dans le stockage d'un contrat. Contrairement à une variable locale dans une fonction, qui disparaît dès que la fonction se termine, une variable d'état persiste d'une transaction à l'autre.

## Ce que vous allez construire

Implémentez `NumberBox` dans `src/NumberBox.sol` :

1. `constructor(uint256 initialValue)` — stocke `initialValue` dans `storedValue`.
2. `getNumber() external view returns (uint256)` — renvoie la valeur actuelle de `storedValue`.
3. `setNumber(uint256 nextValue) external` — met à jour `storedValue` avec `nextValue` et émet `NumberUpdated(nextValue)`.
4. `clear() external` — remet `storedValue` à `0` et émet `NumberUpdated(0)`.
