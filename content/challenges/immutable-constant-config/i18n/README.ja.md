# immutable と constant による手数料設定

## 問題

`src/FeeConfig.sol` に `FeeConfig` を実装してください。このコントラクトは、デプロイ後は
変更されない手数料設定を保持します。すべてのデプロイで共通の上限値は `constant` とし、
デプロイする側が選ぶ値はコンストラクタで検証して `immutable` として保存します。

## 必須インターフェース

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

## ルール

1. `treasury_ == address(0)` の場合、コンストラクタは `ZeroTreasury()` でリバートします。
2. `feeBps_ > MAX_FEE_BPS` の場合、コンストラクタは `FeeTooHigh(feeBps_, MAX_FEE_BPS)` でリバートします。
   手数料がちょうど `MAX_FEE_BPS` の場合は許可され、ゼロの場合も許可されます。treasury の確認を
   先に行います。
3. `treasury` と `feeBps` はコンストラクタの引数を保持します。`deployedAt` はコンストラクタ実行時の
   `block.timestamp` です。
4. `feeFor(amount)` は `amount * feeBps / BPS_DENOMINATOR` を切り捨てで返します。
5. `netAmount(amount)` は `amount - feeFor(amount)` を返すため、手数料と差引後の金額の合計は常に `amount` に一致します。
6. `unlockTime()` は `deployedAt + LOCK_PERIOD` を返します。
7. `isUnlocked()` は `block.timestamp >= unlockTime()` になると `true` を返します。

定数と 3 つの immutable は、スターターコードで宣言済みです。名前、型、値を変更しないでください。

## テストで確認する内容

- 定数と保存された設定値。
- エラー引数を含むコンストラクタの 2 つのリバート経路と、手数料の境界値。
- 通常、ごく少額、非常に大きい入力に対する手数料と差引後の金額。
- ロック解除時刻とロックの境界。
