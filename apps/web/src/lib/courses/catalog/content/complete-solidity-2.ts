import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "sol2-mod-1": [
    {
      title: "Storage slots and variable packing",
      explain: [
        "A contract's permanent data lives in storage, which is a long row of slots. Each slot holds 32 bytes. Solidity gives state variables their slots in the order you declare them, starting at slot 0.",
        "A variable smaller than 32 bytes does not always need a whole slot. If the next variable fits in the space left over, the compiler packs both into the same slot. Reading or writing a slot is one of the most expensive things a contract does, so packing values that are used together saves gas. Declaration order decides what gets packed, so group small variables next to each other.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Unpacked {
    uint128 a; // slot 0
    uint256 b; // slot 1 (does not fit beside a)
    uint128 c; // slot 2
}

contract Packed {
    uint128 a; // slot 0
    uint128 c; // slot 0 (shares the slot with a)
    uint256 b; // slot 1
}`,
        caption: "Reordering the same three variables cuts storage use from three slots to two.",
      },
      keyPoints: [
        "Storage is a row of 32-byte slots assigned in declaration order.",
        "Neighbouring small variables share a slot when they fit.",
        "Put small variables that are used together next to each other.",
      ],
    },
    {
      title: "Where mappings and dynamic arrays live",
      explain: [
        "Mappings and dynamic arrays can grow without limit, so they cannot sit in a fixed row of slots. Solidity gives each one a single base slot and works out the real locations with keccak256, the hash function built into Ethereum.",
        "For a mapping, the base slot itself stays empty. The value for a key is stored at the hash of the key together with the base slot number. For a dynamic array, the base slot holds the length, and the elements start at the hash of the base slot and continue one after another. Because hash outputs are spread across a vast space, different variables do not collide in practice.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Layout {
    uint256 total;                         // slot 0
    mapping(address => uint256) balances;  // base slot 1
    uint256[] items;                       // base slot 2 holds items.length

    function balanceSlot(address user) external pure returns (bytes32) {
        return keccak256(abi.encode(user, uint256(1)));
    }

    function firstItemSlot() external pure returns (bytes32) {
        return keccak256(abi.encode(uint256(2)));
    }
}`,
        caption: "The two functions compute where a mapping value and the first array element are stored.",
      },
      keyPoints: [
        "A mapping value lives at the hash of its key and the mapping's base slot.",
        "A dynamic array stores its length in the base slot and its elements from the hash of that slot.",
        "Mappings keep no list of keys, so they cannot be looped over.",
      ],
    },
    {
      title: "Storage, memory and calldata costs",
      explain: [
        "Solidity has three main places to keep data. Storage is permanent and by far the most expensive. Memory is a scratch area that is wiped when the call ends and is cheap for small amounts. Calldata is the read-only input sent with the call, and it is the cheapest to read.",
        "This affects everyday code. Mark array and string parameters of external functions as calldata when you only read them, so they are not copied into memory. Inside a loop, copy a storage value into a local variable once instead of reading the slot on every pass, and write the result back once at the end.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 public total;

// calldata: the array is read in place, not copied.
function addAll(uint256[] calldata values) external {
    uint256 sum = total;            // one storage read
    for (uint256 i = 0; i < values.length; i++) {
        sum += values[i];           // work on the stack
    }
    total = sum;                    // one storage write
}`,
        caption: "The loop touches storage twice in total instead of twice per element.",
      },
      keyPoints: [
        "Storage is permanent and costly; memory is temporary; calldata is read-only input.",
        "Use calldata for external parameters you do not modify.",
        "Cache storage values in local variables inside loops.",
      ],
    },
    {
      title: "Constants, immutables and bitmaps",
      explain: [
        "A constant is a value fixed when the code is compiled. An immutable is set once in the constructor and can never change after that. Neither one uses a storage slot. The value is written into the contract's code, so reading it is much cheaper than reading storage.",
        "A bitmap is a way to store many yes or no flags in very little space. A bool normally takes a whole slot when stored in a mapping. A bitmap uses each of the 256 bits in one slot as a separate flag. You find the right word by dividing the index by 256 and the right bit with the remainder.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 public constant MAX_SUPPLY = 10_000;
address public immutable deployer = msg.sender;

mapping(uint256 => uint256) private claimedBits;

function isClaimed(uint256 index) public view returns (bool) {
    return claimedBits[index / 256] & (1 << (index % 256)) != 0;
}

function _setClaimed(uint256 index) internal {
    claimedBits[index / 256] |= (1 << (index % 256));
}`,
        caption: "One storage slot tracks 256 claim flags, and the two fixed values use no slot at all.",
      },
      keyPoints: [
        "Constants and immutables live in code, not storage, so reads are cheap.",
        "An immutable is assigned once at deployment.",
        "A bitmap packs 256 true or false flags into one slot.",
      ],
    },
  ],
  "sol2-mod-2": [
    {
      title: "ERC-20 allowances, minting caps and burning",
      explain: [
        "ERC-20 is the standard interface for fungible tokens. An allowance lets a spender move tokens for an owner, up to an approved amount. Each transferFrom must lower the allowance by what was moved.",
        "Minting creates new tokens and raises the total supply. A cap is a hard upper limit on supply, checked on every mint, so holders know the token cannot be inflated past it. Burning destroys tokens and lowers the supply. A holder can burn their own tokens. Burning someone else's, often called burnFrom, must spend allowance first, just like a transfer would.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 public immutable cap;

function mint(address to, uint256 amount) external onlyOwner {
    if (totalSupply + amount > cap) revert CapExceeded();
    totalSupply += amount;
    balanceOf[to] += amount;
    emit Transfer(address(0), to, amount);
}
function burnFrom(address from, uint256 amount) external {
    allowance[from][msg.sender] -= amount; // reverts if allowance is too low
    balanceOf[from] -= amount;
    totalSupply -= amount;
    emit Transfer(from, address(0), amount);
}`,
        caption: "Minting respects a supply cap, and burning another account's tokens uses up allowance.",
      },
      keyPoints: [
        "Check the cap on every mint, against supply after the mint.",
        "burnFrom must reduce the caller's allowance.",
        "Mint and burn emit Transfer events from and to the zero address.",
      ],
    },
    {
      title: "ERC-721 safe transfers and receiver checks",
      explain: [
        "ERC-721 is the NFT standard. Its plain transferFrom moves a token to any address without question. If that address is a contract with no code for handling NFTs, the token is stuck there forever.",
        "safeTransferFrom adds a check. When the receiver is a contract, the token calls onERC721Received on it. The receiver must return a specific four-byte value, the selector of that function, to show it knows how to handle NFTs. Any other answer reverts the transfer. Be aware that this hands control to the receiver in the middle of your function, so update ownership before making the call.",
      ],
      example: {
        lang: "Solidity",
        code: `function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public {
    transferFrom(from, to, tokenId); // ownership is updated first

    if (to.code.length > 0) {
        bytes4 answer = IERC721Receiver(to).onERC721Received(msg.sender, from, tokenId, data);
        if (answer != IERC721Receiver.onERC721Received.selector) {
            revert UnsafeRecipient();
        }
    }
}`,
        caption: "After moving the token, the contract asks a contract receiver to confirm it can hold NFTs.",
      },
      keyPoints: [
        "safeTransferFrom calls onERC721Received when the receiver is a contract.",
        "The transfer reverts unless the expected selector is returned.",
        "The receiver call is an external call, so finish state changes before it.",
      ],
    },
    {
      title: "ERC-4626 vaults: shares versus assets",
      explain: [
        "ERC-4626 is a standard for vaults. A vault accepts one token, called the asset, and gives the depositor shares, which are themselves ERC-20 tokens. Shares represent a slice of everything the vault holds.",
        "The two numbers are not the same. If the vault earns yield, total assets grow while the share count stays put, so each share becomes worth more. Conversion uses the ratio of total shares to total assets. Rounding must always favor the vault: round down the shares given on deposit and the assets paid on redeem, and round up the other way. Otherwise small rounding gains can be drained from other holders.",
      ],
      example: {
        lang: "Solidity",
        code: `function convertToShares(uint256 assets) public view returns (uint256) {
    uint256 supply = totalSupply;
    return supply == 0 ? assets : (assets * supply) / totalAssets();
}

function convertToAssets(uint256 shares) public view returns (uint256) {
    uint256 supply = totalSupply;
    return supply == 0 ? shares : (shares * totalAssets()) / supply;
}`,
        caption: "Both conversions use the same ratio and round down.",
      },
      keyPoints: [
        "Assets are the underlying token; shares are the claim on them.",
        "Share price rises as the vault's assets grow.",
        "Always round in favor of the vault and its existing holders.",
      ],
    },
    {
      title: "Tokens that do not follow the standard exactly",
      explain: [
        "ERC-20 says transfer and transferFrom return true on success. Some widely used tokens return nothing at all. Code that expects a return value reverts when it calls them, and code that ignores return values can miss a failure from tokens that return false instead of reverting.",
        "Other tokens change the amounts. A fee-on-transfer token delivers less than was sent. A rebasing token changes balances by itself over time. To stay safe, use a helper such as OpenZeppelin's SafeERC20, which handles missing return values, and measure what really arrived by comparing your balance before and after the transfer.",
      ],
      example: {
        lang: "Solidity",
        code: `using SafeERC20 for IERC20;

function deposit(IERC20 token, uint256 amount) external {
    uint256 before = token.balanceOf(address(this));
    token.safeTransferFrom(msg.sender, address(this), amount);
    uint256 received = token.balanceOf(address(this)) - before;

    // Credit what arrived, not what was requested.
    deposits[msg.sender][token] += received;
}`,
        caption: "The deposit credits the measured balance change, which stays correct for fee-on-transfer tokens.",
      },
      keyPoints: [
        "Some tokens return no value or return false instead of reverting.",
        "SafeERC20 wraps transfers so both cases are handled.",
        "Measure balance changes when a token may take fees.",
      ],
    },
  ],
  "sol2-mod-3": [
    {
      title: "How delegatecall works",
      explain: [
        "A normal call runs another contract's code using that contract's own storage. delegatecall is different. It borrows the other contract's code and runs it as if it were part of the caller. Storage, balance, msg.sender and msg.value all stay those of the calling contract.",
        "This is what makes upgrades possible. A small proxy contract holds the data and forwards every call with delegatecall to an implementation contract that holds the logic. Swap the implementation address and the logic changes while the address and data stay. The danger is the same feature: the borrowed code can write to any slot of the caller, so only delegatecall to code you trust.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Logic {
    uint256 public value; // slot 0
    function setValue(uint256 v) external { value = v; }
}

contract Caller {
    uint256 public value; // slot 0, same position as in Logic

    function run(address logic, uint256 v) external {
        (bool ok, ) = logic.delegatecall(abi.encodeCall(Logic.setValue, (v)));
        require(ok, "delegatecall failed");
        // Caller.value is now v. Logic.value is unchanged.
    }
}`,
        caption: "Logic's code runs, but it writes to slot 0 of Caller.",
      },
      keyPoints: [
        "delegatecall runs foreign code against the caller's storage.",
        "msg.sender and msg.value are kept from the original call.",
        "Never delegatecall to an address an attacker can choose.",
      ],
    },
    {
      title: "Transparent, UUPS and beacon proxies",
      explain: [
        "These are the three common proxy designs. They differ in where the upgrade logic lives. In a transparent proxy the upgrade function is in the proxy and only an admin address can reach it. Calls from the admin are never forwarded, which avoids function name clashes.",
        "In UUPS the upgrade function lives in the implementation. The proxy is smaller and cheaper to call, but every new implementation must keep a protected upgrade function, or the contract can no longer be upgraded or can be hijacked.",
        "A beacon proxy asks a separate beacon contract for the implementation address. Changing the beacon upgrades every proxy that points to it in one transaction.",
      ],
      example: {
        lang: "Solidity",
        code: `import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract VaultV1 is UUPSUpgradeable, OwnableUpgradeable {
    function initialize(address owner_) external initializer {
        __Ownable_init(owner_);
    }

    // Without this check, anyone could replace the logic.
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}
}`,
        caption: "A UUPS implementation that lets only the owner approve an upgrade.",
      },
      keyPoints: [
        "Transparent: upgrade logic in the proxy, guarded by an admin.",
        "UUPS: upgrade logic in the implementation, which must protect it.",
        "Beacon: many proxies share one implementation pointer.",
      ],
    },
    {
      title: "Initializers instead of constructors",
      explain: [
        "A constructor runs once when a contract is deployed and writes to that contract's own storage. With a proxy, the implementation's constructor writes to the implementation, not to the proxy that holds the real data. So the proxy would start with nothing set.",
        "Upgradeable contracts use an ordinary function, usually called initialize, that is called through the proxy right after deployment. It must be callable only once. If it is left open, the first person to call it becomes the owner. OpenZeppelin's initializer modifier enforces the single call. It is also good practice to lock the implementation contract itself so nobody can initialize it directly.",
      ],
      example: {
        lang: "Solidity",
        code: `import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract Treasury is Initializable {
    address public owner;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers(); // lock the implementation itself
    }

    function initialize(address owner_) external initializer {
        owner = owner_;
    }
}`,
        caption: "initialize can run once through the proxy and never on the bare implementation.",
      },
      keyPoints: [
        "Constructors do not set state in a proxy's storage.",
        "An initializer must run exactly once, in the same transaction as deployment where possible.",
        "Disable initializers on the implementation contract.",
      ],
    },
    {
      title: "Keeping storage layouts compatible",
      explain: [
        "After an upgrade the new code reads the same slots the old code wrote. If the new version reorders, removes or changes the type of a state variable, it will read old data as the wrong thing.",
        "The rule is to only add new variables at the end. Never insert in the middle and never change existing ones. With inheritance this gets harder, since a parent contract that adds a variable shifts every child. One answer is namespaced storage, described in ERC-7201: each module keeps its variables in a struct at a slot derived from a hash of a unique name, far from the others.",
      ],
      example: {
        lang: "Solidity",
        code: `// V1 layout: owner in slot 0, totalSupply in slot 1.
// Wrong: feeBps is inserted first and pushes everything down a slot.
contract TokenV2Bad {
    uint256 public feeBps;      // slot 0 (where owner used to be)
    address public owner;       // slot 1 (where totalSupply used to be)
    uint256 public totalSupply; // slot 2
}

// Right: existing variables keep their slots, new ones go last.
contract TokenV2 {
    address public owner;       // slot 0
    uint256 public totalSupply; // slot 1
    uint256 public feeBps;      // slot 2
}`,
        caption: "Appending the new variable keeps old data readable; inserting it corrupts the layout.",
      },
      keyPoints: [
        "New code must agree with old code on what every slot means.",
        "Only append state variables; never reorder, remove or retype them.",
        "Namespaced storage keeps each module's variables at its own hashed location.",
      ],
    },
  ],
  "sol2-mod-4": [
    {
      title: "ECDSA signatures and ecrecover",
      explain: [
        "ECDSA is the signature scheme Ethereum accounts use. A private key signs a 32-byte hash and produces three values called v, r and s. Anyone can then work out which address made the signature without ever seeing the private key.",
        "Solidity's built-in ecrecover does that recovery. It has two sharp edges. For an invalid signature it returns the zero address instead of reverting, so a check against an unset signer variable would pass. And every signature has a second valid form with a different s value, which breaks code that tracks used signatures by their bytes. OpenZeppelin's ECDSA library handles both, so use it instead of calling ecrecover yourself.",
      ],
      example: {
        lang: "Solidity",
        code: `// Risky: returns address(0) on a bad signature.
function recoverRaw(bytes32 digest, uint8 v, bytes32 r, bytes32 s) public pure returns (address) {
    address signer = ecrecover(digest, v, r, s);
    require(signer != address(0), "invalid signature");
    return signer;
}

// Preferred: reverts on invalid or malleable signatures.
function recoverSafe(bytes32 digest, bytes calldata signature) public pure returns (address) {
    return ECDSA.recover(digest, signature);
}`,
        caption: "Raw ecrecover needs a manual zero-address check, while the library version reverts for you.",
      },
      keyPoints: [
        "A signature lets a contract recover the address that signed a hash.",
        "ecrecover returns the zero address on failure and must be checked.",
        "Prefer a tested library, which also rejects malleable signatures.",
      ],
    },
    {
      title: "EIP-712 typed data and domain separators",
      explain: [
        "Signing a bare hash shows the user a meaningless string of characters in their wallet. EIP-712 is a standard for signing structured data, so the wallet can display named fields such as spender and amount, and the user can see what they are agreeing to.",
        "The final hash has two parts. The struct hash covers the message fields along with a type hash that describes their names and types. The domain separator covers the app name, version, chain id and the address of the verifying contract. Because the domain is mixed in, a signature for one contract or chain is useless on another.",
      ],
      example: {
        lang: "Solidity",
        code: `bytes32 constant ORDER_TYPEHASH =
    keccak256("Order(address maker,uint256 amount,uint256 nonce)");

function hashOrder(address maker, uint256 amount, uint256 nonce) public view returns (bytes32) {
    bytes32 structHash = keccak256(abi.encode(ORDER_TYPEHASH, maker, amount, nonce));
    return keccak256(abi.encodePacked("\\x19\\x01", DOMAIN_SEPARATOR, structHash));
}`,
        caption: "The digest a wallet signs is built from the domain separator and the hash of the typed message.",
      },
      keyPoints: [
        "EIP-712 lets wallets show readable fields before signing.",
        "The domain separator ties a signature to one contract on one chain.",
        "The type string must match the struct exactly, including field order.",
      ],
    },
    {
      title: "Permit: token approvals by signature",
      explain: [
        "Normally a user must send an approve transaction before a contract can pull their tokens, then a second transaction to do the real action. Permit, defined in EIP-2612, removes the first step. The user signs an EIP-712 message that names the spender, the amount and a deadline.",
        "Anyone can then submit that signature to the token's permit function, which checks it and sets the allowance. An app can call permit and transferFrom together in one transaction. Not every token supports permit, so check before relying on it. Since anyone who sees a signed permit can submit it, your contract should not fail if the allowance is already set.",
      ],
      example: {
        lang: "Solidity",
        code: `function depositWithPermit(
    uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s
) external {
    // If someone already submitted this permit, the call fails; carry on anyway.
    try IERC20Permit(address(token)).permit(
        msg.sender, address(this), amount, deadline, v, r, s
    ) {} catch {}

    token.transferFrom(msg.sender, address(this), amount);
    balances[msg.sender] += amount;
}`,
        caption: "Approval and deposit happen in one transaction, and a permit used early by someone else does not block the deposit.",
      },
      keyPoints: [
        "Permit sets an allowance from a signature instead of a transaction.",
        "The signed message includes owner, spender, value, nonce and deadline.",
        "Do not assume every token implements permit.",
      ],
    },
    {
      title: "Nonces, deadlines and replay protection",
      explain: [
        "A signature does not expire by itself. Once someone has it, they can submit it again unless the contract refuses. Using a signature a second time is called a replay attack.",
        "Three fields in the signed message close the gap. A nonce is a counter kept per signer. The contract checks that the nonce in the message matches and then increases it, so each signature works once. A deadline is a timestamp after which the signature is rejected, which limits how long a leaked signature stays dangerous. The chain id and contract address, usually supplied by the EIP-712 domain, stop the signature being used on another chain or contract.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => uint256) public nonces;

function execute(address signer, uint256 amount, uint256 deadline, bytes calldata sig) external {
    if (block.timestamp > deadline) revert Expired();

    uint256 nonce = nonces[signer]++; // read the current nonce, then use it up
    bytes32 structHash = keccak256(abi.encode(EXEC_TYPEHASH, signer, amount, nonce, deadline));
    bytes32 digest = _hashTypedDataV4(structHash);

    if (ECDSA.recover(digest, sig) != signer) revert InvalidSignature();
    _pay(signer, amount);
}`,
        caption: "The signature is rejected if it is late, and its nonce is consumed so it cannot be used again.",
      },
      keyPoints: [
        "A nonce makes each signature single-use.",
        "A deadline limits how long a signature is valid.",
        "Chain id and contract address stop cross-chain and cross-contract replay.",
      ],
    },
  ],
  "sol2-mod-5": [
    {
      title: "Constant-product swaps",
      explain: [
        "A constant-product pool is the simplest kind of automated market maker, a contract that swaps tokens against its own reserves. It holds two tokens, x and y. The rule is that x times y must not decrease after a swap.",
        "When a trader adds token x, the pool works out how much y it can give while keeping the product the same. The more you take relative to the reserves, the worse the price becomes. Real pools also keep a small fee from the input. Callers should pass a minimum output amount so the swap reverts if the price moved against them before their transaction was included.",
      ],
      example: {
        lang: "Solidity",
        code: `function swapXForY(uint256 amountIn, uint256 minOut) external returns (uint256 amountOut) {
    uint256 inAfterFee = (amountIn * 997) / 1000; // 0.3% fee
    amountOut = (inAfterFee * reserveY) / (reserveX + inAfterFee);
    if (amountOut < minOut) revert Slippage();

    reserveX += amountIn;
    reserveY -= amountOut;

    tokenX.transferFrom(msg.sender, address(this), amountIn);
    tokenY.transfer(msg.sender, amountOut);
}`,
        caption: "The output keeps the product of the reserves from falling, and minOut protects the trader.",
      },
      keyPoints: [
        "The product of the two reserves must not fall during a swap.",
        "Larger trades move the price more.",
        "A minimum output guards the trader against a changed price.",
      ],
    },
    {
      title: "Staking rewards with reward-per-token",
      explain: [
        "A staking contract pays rewards over time to users who lock tokens in it. The simple approach, looping over every staker to add rewards, costs more gas as users join and eventually cannot run at all.",
        "The reward-per-token method avoids loops. The contract keeps one global number: the total reward earned so far by a single staked token. It grows with time and shrinks in speed as more tokens are staked. Each user stores the value of that number at their last action. Their new reward is their stake times the growth since then. Update the global number and the user's record before any stake, withdraw or claim.",
      ],
      example: {
        lang: "Solidity",
        code: `function rewardPerToken() public view returns (uint256) {
    if (totalStaked == 0) return rewardPerTokenStored;
    uint256 elapsed = block.timestamp - lastUpdate;
    return rewardPerTokenStored + (elapsed * rewardRate * 1e18) / totalStaked;
}

function earned(address user) public view returns (uint256) {
    uint256 growth = rewardPerToken() - userRewardPerTokenPaid[user];
    return rewards[user] + (staked[user] * growth) / 1e18;
}`,
        caption: "A user's reward is their stake multiplied by how much the global counter grew since their last update.",
      },
      keyPoints: [
        "One global counter replaces a loop over all stakers.",
        "Each user stores the counter value from their last action.",
        "Update the accounting before changing any stake.",
      ],
    },
    {
      title: "Collateral and loan-to-value limits",
      explain: [
        "On-chain lending has no credit checks, so loans are backed by collateral, an asset the borrower locks in the contract. Loan-to-value, or LTV, is the debt divided by the value of the collateral. A protocol sets a maximum LTV below 100 percent, so every loan is worth less than what secures it.",
        "If the collateral falls in value, the LTV rises. Past a set threshold the position can be liquidated: anyone may repay part of the debt and take collateral at a discount. The contract must check the limit on every borrow and every collateral withdrawal, using a price from an oracle, a contract that reports market prices.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 public constant MAX_LTV_BPS = 7_500; // 75%, in basis points

function borrow(uint256 amount) external {
    uint256 newDebt = debt[msg.sender] + amount;
    uint256 collateralValue = (collateral[msg.sender] * price()) / 1e18;

    if (newDebt * 10_000 > collateralValue * MAX_LTV_BPS) revert ExceedsMaxLtv();

    debt[msg.sender] = newDebt;
    stable.transfer(msg.sender, amount);
}`,
        caption: "A borrow is refused when it would push debt above 75% of the collateral's value.",
      },
      keyPoints: [
        "LTV is debt divided by collateral value.",
        "Check the limit on borrows and on collateral withdrawals.",
        "Liquidation closes positions that become too risky.",
      ],
    },
    {
      title: "Reading price oracles safely",
      explain: [
        "A contract cannot see market prices by itself. An oracle is a contract that publishes them on chain. Chainlink price feeds are a common choice: independent operators report prices and the feed stores the latest agreed answer.",
        "Never use the answer blindly. Check that it is positive. Check when it was last updated, and reject it if it is older than you can accept, because a feed can stall while the market keeps moving. Read the feed's decimals instead of assuming a fixed number, since feeds differ. On layer 2 networks, also check the sequencer uptime feed where one is provided.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 public constant MAX_AGE = 1 hours;

function latestPrice() public view returns (uint256 price, uint8 decimals) {
    (, int256 answer, , uint256 updatedAt, ) = feed.latestRoundData();

    if (answer <= 0) revert InvalidPrice();
    if (block.timestamp - updatedAt > MAX_AGE) revert StalePrice();

    return (uint256(answer), feed.decimals());
}`,
        caption: "The price is rejected if it is zero, negative or older than one hour.",
      },
      keyPoints: [
        "Validate that the price is positive and recent.",
        "Pick a maximum age that suits how often the feed updates.",
        "Read decimals from the feed instead of hard-coding them.",
      ],
    },
  ],
  "sol2-mod-6": [
    {
      title: "Reentrancy and checks-effects-interactions",
      explain: [
        "When your contract sends ETH or calls another contract, that other code runs before your function finishes. It can call back into your contract. This is reentrancy. If your state is not yet updated, the second call sees stale balances and can take funds twice.",
        "The checks-effects-interactions pattern fixes the order. Check the inputs and permissions first. Then apply the effects, meaning update your own storage. Only then interact with outside contracts. Reentrancy can also cross functions: a callback may enter a different function that reads the same stale state. A reentrancy guard, a lock shared by all the functions that touch that state, covers that case.",
      ],
      example: {
        lang: "Solidity",
        code: `// Vulnerable: the balance is cleared after the external call.
function withdrawBad() external {
    uint256 amount = balances[msg.sender];
    (bool ok, ) = msg.sender.call{value: amount}("");
    require(ok);
    balances[msg.sender] = 0;
}
// Fixed: effects before interactions.
function withdraw() external {
    uint256 amount = balances[msg.sender];
    balances[msg.sender] = 0;
    (bool ok, ) = msg.sender.call{value: amount}("");
    if (!ok) revert TransferFailed();
}`,
        caption: "Moving one line makes a nested call see a zero balance.",
      },
      keyPoints: [
        "External calls hand control to code you do not own.",
        "Update state before calling out.",
        "Guard every function that shares state, not only the obvious one.",
      ],
    },
    {
      title: "Access control mistakes",
      explain: [
        "Access control decides who may call a function. Many of the largest losses came from simple gaps here, not clever math. Functions in Solidity are callable by anyone unless you restrict them, so a forgotten modifier on a mint, withdraw or upgrade function is an open door.",
        "Common mistakes include an initializer that can be called by anyone or more than once, using tx.origin instead of msg.sender, checking a role but for the wrong account, and leaving a helper function public when it should be internal. Review every function that changes state and ask who should be allowed to call it. Prefer well-tested modules such as OpenZeppelin's Ownable and AccessControl.",
      ],
      example: {
        lang: "Solidity",
        code: `// Bug: anyone can mint.
function mint(address to, uint256 amount) external {
    _mint(to, amount);
}

// Fixed: restricted to a role.
function mintSafe(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
    _mint(to, amount);
}

// Bug: internal helper left public, so anyone can change the fee.
function _setFee(uint256 newFee) public { fee = newFee; }`,
        caption: "A missing modifier and a wrongly public helper both let any caller in.",
      },
      keyPoints: [
        "External and public functions are open to everyone by default.",
        "Protect initializers, mint, withdraw and upgrade functions first.",
        "Authorize with msg.sender, never tx.origin.",
      ],
    },
    {
      title: "Price manipulation",
      explain: [
        "Many protocols need a price to decide how much a user can borrow or receive. A tempting shortcut is the spot price of a liquidity pool, the ratio of its two reserves right now. That number can be moved by anyone with enough tokens.",
        "A flash loan, a loan taken and repaid within one transaction, gives an attacker that size for almost nothing. They swap a large amount to distort the pool, use your protocol at the false price, swap back and repay. Defend by using prices that are costly to move: an oracle network such as Chainlink, or a time-weighted average price that averages the pool over many blocks.",
      ],
      example: {
        lang: "Solidity",
        code: `// Unsafe: one large swap in the same transaction changes this value.
function spotPrice() public view returns (uint256) {
    return (reserveUsd * 1e18) / reserveToken;
}

// Safer: a price from an independent feed, with freshness checked.
function oraclePrice() public view returns (uint256) {
    (, int256 answer, , uint256 updatedAt, ) = feed.latestRoundData();
    if (answer <= 0 || block.timestamp - updatedAt > 1 hours) revert BadPrice();
    return uint256(answer);
}`,
        caption: "A pool's reserve ratio can be pushed around in one transaction, while an external feed cannot.",
      },
      keyPoints: [
        "A pool's spot price is easy to move within a single transaction.",
        "Flash loans remove the need for the attacker to own capital.",
        "Use oracle feeds or time-weighted averages for anything that holds value.",
      ],
    },
    {
      title: "Denial of service and pull payments",
      explain: [
        "Denial of service means a contract gets stuck so that honest users cannot use it. A classic cause is a push payment: the contract sends ETH to someone in the middle of a larger action. If that receiver is a contract that always reverts, the whole action fails every time.",
        "Loops over a list that users can grow are another cause. Once the list is long enough, the loop needs more gas than a block allows. The fix for both is pull payments. Record what each account is owed, and let each one withdraw it in their own transaction. A failing receiver then only blocks itself.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => uint256) public pendingReturns;

function bid() external payable {
    if (msg.value <= highestBid) revert BidTooLow();
    pendingReturns[highestBidder] += highestBid;
    highestBidder = msg.sender;
    highestBid = msg.value;
}
function withdraw() external {
    uint256 amount = pendingReturns[msg.sender];
    pendingReturns[msg.sender] = 0;
    (bool ok, ) = msg.sender.call{value: amount}("");
    if (!ok) revert TransferFailed();
}`,
        caption: "The outbid user collects their refund themselves, so they cannot block new bids.",
      },
      keyPoints: [
        "Pushing payments lets one reverting receiver block everyone.",
        "Unbounded loops can exceed the block gas limit.",
        "Record what is owed and let each user withdraw it.",
      ],
    },
  ],
};
