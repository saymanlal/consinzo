# Configuración de comisiones con immutable y constant

## Planteamiento del problema

Implementa `FeeConfig` en `src/FeeConfig.sol`. El contrato guarda una configuración de comisión que queda fija durante
toda la vida del despliegue. Los límites que son iguales en todos los despliegues son `constant`;
los valores que elige quien despliega se validan en el constructor y se guardan como `immutable`.

## Interfaz requerida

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

## Reglas

1. El constructor revierte con `ZeroTreasury()` cuando `treasury_ == address(0)`.
2. El constructor revierte con `FeeTooHigh(feeBps_, MAX_FEE_BPS)` cuando `feeBps_ > MAX_FEE_BPS`.
   Se permite una comisión de exactamente `MAX_FEE_BPS`, y también una comisión de cero. La comprobación de la tesorería
   se ejecuta primero.
3. `treasury` y `feeBps` contienen los argumentos del constructor. `deployedAt` es el `block.timestamp` en el momento de la
   construcción.
4. `feeFor(amount)` devuelve `amount * feeBps / BPS_DENOMINATOR`, redondeado hacia abajo.
5. `netAmount(amount)` devuelve `amount - feeFor(amount)`, de modo que la comisión más el neto siempre es igual a `amount`.
6. `unlockTime()` devuelve `deployedAt + LOCK_PERIOD`.
7. `isUnlocked()` devuelve `true` una vez que `block.timestamp >= unlockTime()`.

Las constantes y los tres immutables ya están declarados en el código inicial. No cambies sus
nombres, tipos ni valores.

## Qué comprueban las pruebas

- Las constantes y la configuración almacenada.
- Las dos rutas de revert del constructor, incluidos los argumentos de los errores, y los valores límite de la comisión.
- Los importes de comisión y neto para entradas normales, diminutas y muy grandes.
- El momento de desbloqueo y el límite del bloqueo.
