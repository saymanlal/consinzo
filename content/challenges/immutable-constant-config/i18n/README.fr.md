# Configuration de frais avec immutable et constant

## Énoncé du problème

Implémentez `FeeConfig` dans `src/FeeConfig.sol`. Le contrat contient un réglage de frais fixé pour
toute la durée de vie du déploiement. Les limites identiques pour chaque déploiement sont `constant` ;
les valeurs choisies par le déployeur sont validées dans le constructeur et stockées en `immutable`.

## Interface requise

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

## Règles

1. Le constructeur effectue un revert avec `ZeroTreasury()` lorsque `treasury_ == address(0)`.
2. Le constructeur effectue un revert avec `FeeTooHigh(feeBps_, MAX_FEE_BPS)` lorsque `feeBps_ > MAX_FEE_BPS`.
   Des frais exactement égaux à `MAX_FEE_BPS` sont autorisés, de même que des frais nuls. La vérification
   de la trésorerie s'exécute en premier.
3. `treasury` et `feeBps` contiennent les arguments du constructeur. `deployedAt` vaut `block.timestamp` au
   moment de la construction.
4. `feeFor(amount)` renvoie `amount * feeBps / BPS_DENOMINATOR`, arrondi à l'inférieur.
5. `netAmount(amount)` renvoie `amount - feeFor(amount)`, de sorte que les frais plus le net égalent toujours `amount`.
6. `unlockTime()` renvoie `deployedAt + LOCK_PERIOD`.
7. `isUnlocked()` renvoie `true` dès que `block.timestamp >= unlockTime()`.

Les constantes et les trois variables immutables sont déjà déclarées dans le code de départ. Ne modifiez
ni leurs noms, ni leurs types, ni leurs valeurs.

## Ce que vérifient les tests

- Les constantes et la configuration stockée.
- Les deux chemins de revert du constructeur, y compris les arguments des erreurs, et les valeurs limites des frais.
- Les frais et les montants nets pour des entrées ordinaires, minuscules et très grandes.
- L'heure de déverrouillage et la limite du verrou.
