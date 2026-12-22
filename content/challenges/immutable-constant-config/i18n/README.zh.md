# 不可变量与常量手续费配置

## 问题描述

在 `src/FeeConfig.sol` 中实现 `FeeConfig`。该合约持有一项在部署的整个生命周期内固定不变的
手续费配置。对每次部署都相同的限制值使用 `constant`；由部署者选择的值在构造函数中校验，
并存为 `immutable`。

## 要求的接口

```solidity
uint256 public constant BPS_DENOMINATOR = 10_000;
uint256 public constant MAX_FEE_BPS = 1_000;      // 10%
uint256 public constant LOCK_PERIOD = 7 days;

address public immutable treasury;
uint256 public immutable feeBps;
uint256 public immutable deployedAt;

error ZeroTreasury();
error FeeTooHigh(uint256 feeBps, uint256 maxFeeBps);

constructor(address treasury_, uint256 feeBps_);

function feeFor(uint256 amount) external view returns (uint256);
function netAmount(uint256 amount) external view returns (uint256);
function unlockTime() external view returns (uint256);
function isUnlocked() external view returns (bool);
```

## 规则

1. 当 `treasury_ == address(0)` 时，构造函数以 `ZeroTreasury()` 回滚。
2. 当 `feeBps_ > MAX_FEE_BPS` 时，构造函数以 `FeeTooHigh(feeBps_, MAX_FEE_BPS)` 回滚。
   手续费恰好等于 `MAX_FEE_BPS` 是允许的，手续费为零也允许。treasury 检查最先执行。
3. `treasury` 和 `feeBps` 保存构造函数参数。`deployedAt` 为构造时的 `block.timestamp`。
4. `feeFor(amount)` 返回 `amount * feeBps / BPS_DENOMINATOR`，向下取整。
5. `netAmount(amount)` 返回 `amount - feeFor(amount)`，因此手续费与净额之和始终等于 `amount`。
6. `unlockTime()` 返回 `deployedAt + LOCK_PERIOD`。
7. 一旦 `block.timestamp >= unlockTime()`，`isUnlocked()` 返回 `true`。

常量和三个不可变量已在起始代码中声明。请勿更改它们的名称、类型或值。

## 测试检查内容

- 常量与存储的配置值。
- 构造函数的两条回滚路径（包括错误参数），以及手续费边界值。
- 普通、极小和极大输入下的手续费与净额。
- 解锁时间与锁定边界。
