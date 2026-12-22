# 初めての変数を保存して更新する

**状態変数**は、コントラクトのストレージに永続的に保存されるデータです。関数内のローカル変数は関数の終了と同時に消えますが、状態変数はトランザクションをまたいで保持されます。

## 作るもの

`src/NumberBox.sol` に `NumberBox` を実装してください。

1. `constructor(uint256 initialValue)` — `initialValue` を `storedValue` に保存します。
2. `getNumber() external view returns (uint256)` — 現在の `storedValue` を返します。
3. `setNumber(uint256 nextValue) external` — `storedValue` を `nextValue` に更新し、`NumberUpdated(nextValue)` を発行します。
4. `clear() external` — `storedValue` を `0` にリセットし、`NumberUpdated(0)` を発行します。
