// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice The few BEP-20 functions the lender needs.
interface IBEP20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @notice A PancakeSwap-style liquidity pool holding the collateral token and the stablecoin.
interface ISwapPair {
    function getReserves() external view returns (uint256 reserveCollateral, uint256 reserveStable);
}

/// @notice An independent price feed. `price` is stablecoins per one collateral token,
///         scaled by 1e18. `updatedAt` is the timestamp of the last update.
interface IPriceFeed {
    function latestPrice() external view returns (uint256 price, uint256 updatedAt);
}

/// @title SpotPriceLender
/// @notice Deposit a collateral token and borrow a stablecoin against it, up to 50% of
///         the collateral's value.
contract SpotPriceLender {
    error ZeroAddress();
    error ZeroAmount();
    error InsufficientCollateral();
    error InsufficientLiquidity();
    error RepayExceedsDebt();
    error InvalidPrice();
    error StalePrice();
    error TransferFailed();

    event CollateralDeposited(address indexed user, uint256 amount);
    event CollateralWithdrawn(address indexed user, uint256 amount);
    event Borrowed(address indexed user, uint256 amount);
    event Repaid(address indexed user, uint256 amount);

    /// @notice A user may borrow up to 50% of their collateral's value.
    uint256 public constant LTV_BPS = 5_000;
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant PRICE_SCALE = 1e18;
    /// @notice A feed price older than this is not trusted.
    uint256 public constant MAX_PRICE_AGE = 1 hours;

    IBEP20 public immutable collateralToken;
    IBEP20 public immutable stableToken;
    ISwapPair public immutable pair;
    IPriceFeed public immutable priceFeed;

    mapping(address => uint256) public collateralOf;
    mapping(address => uint256) public debtOf;
    uint256 public totalDebt;

    constructor(address collateralToken_, address stableToken_, address pair_, address priceFeed_) {
        if (
            collateralToken_ == address(0) || stableToken_ == address(0) || pair_ == address(0)
                || priceFeed_ == address(0)
        ) revert ZeroAddress();
        collateralToken = IBEP20(collateralToken_);
        stableToken = IBEP20(stableToken_);
        pair = ISwapPair(pair_);
        priceFeed = IPriceFeed(priceFeed_);
    }

    /// @notice Price of one collateral token in stablecoins, scaled by 1e18.
    function collateralPrice() public view returns (uint256) {
        // The price comes from the independent feed, never from the pool's reserves:
        // anyone can move the reserves inside a single transaction.
        (uint256 price, uint256 updatedAt) = priceFeed.latestPrice();
        if (price == 0) revert InvalidPrice();
        if (updatedAt > block.timestamp || block.timestamp - updatedAt > MAX_PRICE_AGE) revert StalePrice();
        return price;
    }

    /// @notice The largest total debt `user` may have with their current collateral.
    function maxBorrow(address user) public view returns (uint256) {
        return _borrowLimit(collateralOf[user]);
    }

    function depositCollateral(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        collateralOf[msg.sender] += amount;
        if (!collateralToken.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit CollateralDeposited(msg.sender, amount);
    }

    function borrow(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        uint256 newDebt = debtOf[msg.sender] + amount;
        if (newDebt > maxBorrow(msg.sender)) revert InsufficientCollateral();
        if (amount > stableToken.balanceOf(address(this))) revert InsufficientLiquidity();

        debtOf[msg.sender] = newDebt;
        totalDebt += amount;
        if (!stableToken.transfer(msg.sender, amount)) revert TransferFailed();
        emit Borrowed(msg.sender, amount);
    }

    function repay(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        if (amount > debtOf[msg.sender]) revert RepayExceedsDebt();
        debtOf[msg.sender] -= amount;
        totalDebt -= amount;
        if (!stableToken.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit Repaid(msg.sender, amount);
    }

    function withdrawCollateral(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        uint256 held = collateralOf[msg.sender];
        if (amount > held) revert InsufficientCollateral();
        uint256 remaining = held - amount;
        // A user with no debt can always leave, even if no price is available.
        uint256 debt = debtOf[msg.sender];
        if (debt > 0 && debt > _borrowLimit(remaining)) revert InsufficientCollateral();

        collateralOf[msg.sender] = remaining;
        if (!collateralToken.transfer(msg.sender, amount)) revert TransferFailed();
        emit CollateralWithdrawn(msg.sender, amount);
    }

    function _borrowLimit(uint256 collateralAmount) internal view returns (uint256) {
        if (collateralAmount == 0) return 0;
        uint256 value = (collateralAmount * collateralPrice()) / PRICE_SCALE;
        return (value * LTV_BPS) / BPS_DENOMINATOR;
    }
}
