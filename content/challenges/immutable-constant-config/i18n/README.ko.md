# Immutable과 Constant를 사용한 수수료 설정

## 문제 설명

`src/FeeConfig.sol`에 `FeeConfig`를 구현하세요. 이 컨트랙트는 배포 후 수명 동안 바뀌지 않는
수수료 설정을 보관합니다. 모든 배포에서 동일한 한도는 `constant`이고,
배포자가 선택하는 값은 생성자에서 검증한 뒤 `immutable`로 저장합니다.

## 필수 인터페이스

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

## 규칙

1. `treasury_ == address(0)`이면 생성자는 `ZeroTreasury()`로 revert합니다.
2. `feeBps_ > MAX_FEE_BPS`이면 생성자는 `FeeTooHigh(feeBps_, MAX_FEE_BPS)`로 revert합니다.
   정확히 `MAX_FEE_BPS`인 수수료는 허용되며, 수수료 0도 허용됩니다. treasury 검사를
   먼저 수행합니다.
3. `treasury`와 `feeBps`는 생성자 인자를 보관합니다. `deployedAt`은 생성 시점의
   `block.timestamp`입니다.
4. `feeFor(amount)`는 `amount * feeBps / BPS_DENOMINATOR`를 내림하여 반환합니다.
5. `netAmount(amount)`는 `amount - feeFor(amount)`를 반환하므로, 수수료와 순액의 합은 항상 `amount`와 같습니다.
6. `unlockTime()`은 `deployedAt + LOCK_PERIOD`를 반환합니다.
7. `isUnlocked()`는 `block.timestamp >= unlockTime()`이 되면 `true`를 반환합니다.

상수와 immutable 세 개는 시작 코드에 이미 선언되어 있습니다. 이름, 타입, 값을
바꾸지 마세요.

## 테스트 검사 항목

- 상수와 저장된 설정값.
- 에러 인자를 포함한 생성자의 두 가지 revert 경로와 수수료 경계값.
- 일반적인 값, 아주 작은 값, 아주 큰 값에 대한 수수료와 순액.
- 잠금 해제 시각과 잠금 경계.
