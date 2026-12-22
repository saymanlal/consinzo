# Конфигурация комиссии с immutable и constant

## Постановка задачи

Реализуйте `FeeConfig` в файле `src/FeeConfig.sol`. Контракт хранит настройку комиссии, которая
не меняется всё время жизни развёрнутого контракта. Лимиты, одинаковые для всех развёртываний,
объявлены как `constant`; значения, выбранные тем, кто развёртывает контракт, проверяются в
конструкторе и сохраняются как `immutable`.

## Требуемый интерфейс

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

## Правила

1. Конструктор делает revert с `ZeroTreasury()`, если `treasury_ == address(0)`.
2. Конструктор делает revert с `FeeTooHigh(feeBps_, MAX_FEE_BPS)`, если `feeBps_ > MAX_FEE_BPS`.
   Комиссия ровно `MAX_FEE_BPS` разрешена, как и нулевая комиссия. Проверка treasury выполняется
   первой.
3. `treasury` и `feeBps` хранят аргументы конструктора. `deployedAt` — это `block.timestamp` в
   момент создания контракта.
4. `feeFor(amount)` возвращает `amount * feeBps / BPS_DENOMINATOR` с округлением вниз.
5. `netAmount(amount)` возвращает `amount - feeFor(amount)`, поэтому комиссия плюс остаток всегда
   равны `amount`.
6. `unlockTime()` возвращает `deployedAt + LOCK_PERIOD`.
7. `isUnlocked()` возвращает `true`, когда `block.timestamp >= unlockTime()`.

Константы и три immutable-переменные уже объявлены в стартовом коде. Не меняйте их имена, типы
и значения.

## Что проверяют тесты

- Константы и сохранённую конфигурацию.
- Оба пути revert в конструкторе, включая аргументы ошибок, и граничные значения комиссии.
- Суммы комиссии и остатка для обычных, крошечных и очень больших входных значений.
- Время разблокировки и границу блокировки.
