# Gebührenkonfiguration mit immutable und constant

## Aufgabenstellung

Implementiere `FeeConfig` in `src/FeeConfig.sol`. Der Contract enthält eine Gebühreneinstellung, die
für die gesamte Lebensdauer des Deployments feststeht. Grenzen, die für jedes Deployment gleich sind,
sind `constant`; Werte, die der Deployer wählt, werden im Konstruktor geprüft und als `immutable`
gespeichert.

## Erforderliche Schnittstelle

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

## Regeln

1. Der Konstruktor bricht mit `ZeroTreasury()` ab, wenn `treasury_ == address(0)`.
2. Der Konstruktor bricht mit `FeeTooHigh(feeBps_, MAX_FEE_BPS)` ab, wenn `feeBps_ > MAX_FEE_BPS`.
   Eine Gebühr von genau `MAX_FEE_BPS` ist erlaubt, ebenso eine Gebühr von null. Die Prüfung der
   Treasury läuft zuerst.
3. `treasury` und `feeBps` enthalten die Konstruktorargumente. `deployedAt` ist `block.timestamp`
   zum Zeitpunkt der Konstruktion.
4. `feeFor(amount)` gibt `amount * feeBps / BPS_DENOMINATOR` zurück, abgerundet.
5. `netAmount(amount)` gibt `amount - feeFor(amount)` zurück, sodass Gebühr plus Nettobetrag immer
   `amount` ergibt.
6. `unlockTime()` gibt `deployedAt + LOCK_PERIOD` zurück.
7. `isUnlocked()` gibt `true` zurück, sobald `block.timestamp >= unlockTime()`.

Die Konstanten und die drei immutable-Variablen sind im Startercode bereits deklariert. Ändere weder
ihre Namen noch ihre Typen oder Werte.

## Was die Tests prüfen

- Die Konstanten und die gespeicherte Konfiguration.
- Beide Revert-Pfade des Konstruktors, einschließlich der Fehlerargumente, und die Grenzwerte der Gebühr.
- Gebühren- und Nettobeträge für gewöhnliche, winzige und sehr große Eingaben.
- Den Entsperrzeitpunkt und die Grenze der Sperrfrist.
