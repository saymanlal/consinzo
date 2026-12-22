# Configuração de taxa com immutable e constant

## Enunciado do problema

Implemente `FeeConfig` em `src/FeeConfig.sol`. O contrato guarda uma configuração de taxa fixa
durante toda a vida da implantação. Os limites que são iguais em todas as implantações são `constant`;
os valores escolhidos por quem implanta são validados no construtor e armazenados como `immutable`.

## Interface obrigatória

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

## Regras

1. O construtor reverte com `ZeroTreasury()` quando `treasury_ == address(0)`.
2. O construtor reverte com `FeeTooHigh(feeBps_, MAX_FEE_BPS)` quando `feeBps_ > MAX_FEE_BPS`.
   Uma taxa de exatamente `MAX_FEE_BPS` é permitida, assim como uma taxa de zero. A verificação
   do treasury é executada primeiro.
3. `treasury` e `feeBps` guardam os argumentos do construtor. `deployedAt` é o `block.timestamp`
   no momento da construção.
4. `feeFor(amount)` retorna `amount * feeBps / BPS_DENOMINATOR`, arredondado para baixo.
5. `netAmount(amount)` retorna `amount - feeFor(amount)`, de modo que taxa mais líquido sempre é igual a `amount`.
6. `unlockTime()` retorna `deployedAt + LOCK_PERIOD`.
7. `isUnlocked()` retorna `true` quando `block.timestamp >= unlockTime()`.

As constantes e as três immutables já estão declaradas no código inicial. Não altere seus
nomes, tipos ou valores.

## O que os testes verificam

- As constantes e a configuração armazenada.
- Os dois caminhos de revert do construtor, incluindo os argumentos dos erros, e os valores de taxa nos limites.
- Valores de taxa e líquido para entradas comuns, minúsculas e muito grandes.
- O horário de desbloqueio e a fronteira do bloqueio.
