# 存储并更新你的第一个变量

**状态变量**是永久保存在合约存储中的数据。函数内部的局部变量在函数执行完毕后就会消失，而状态变量会跨交易持续存在。

## 你将构建什么

在 `src/NumberBox.sol` 中实现 `NumberBox`：

1. `constructor(uint256 initialValue)` — 将 `initialValue` 存入 `storedValue`。
2. `getNumber() external view returns (uint256)` — 返回当前的 `storedValue`。
3. `setNumber(uint256 nextValue) external` — 将 `storedValue` 更新为 `nextValue`，并触发 `NumberUpdated(nextValue)`。
4. `clear() external` — 将 `storedValue` 重置为 `0`，并触发 `NumberUpdated(0)`。
