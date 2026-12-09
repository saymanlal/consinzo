// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title AntiWhaleToken
/// @notice BEP-20 style token with launch limits: a maximum transfer size and a maximum
///         wallet size, which the owner can loosen and finally remove for good.
contract AntiWhaleToken {
    error NotOwner();
    error ZeroAddress();
    error InsufficientBalance();
    error InsufficientAllowance();
    error MaxTxExceeded(uint256 amount, uint256 maxTxAmount);
    error MaxWalletExceeded(uint256 newBalance, uint256 maxWalletAmount);
    error LimitTooLow();
    error LimitsAlreadyRemoved();

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event LimitsUpdated(uint256 maxTxAmount, uint256 maxWalletAmount);
    event LimitsRemoved();
    event LimitExemptUpdated(address indexed account, bool exempt);
    event PoolUpdated(address indexed pool, bool isPool);

    string public constant name = "Launch Guard Token";
    string public constant symbol = "LGT";
    uint8 public constant decimals = 18;

    /// @notice A limit can never be set below 0.1% of the supply (10 basis points).
    uint256 public constant MIN_LIMIT_BPS = 10;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    address public immutable owner;
    uint256 public totalSupply;

    uint256 public maxTxAmount;
    uint256 public maxWalletAmount;
    bool public limitsActive;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    /// @notice Accounts that skip every limit (owner, treasury, vesting contracts).
    mapping(address => bool) public isLimitExempt;
    /// @notice Liquidity pools: they may hold any amount, but trades with them are still size-limited.
    mapping(address => bool) public isPool;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(uint256 initialSupply, uint256 maxTxAmount_, uint256 maxWalletAmount_) {
        owner = msg.sender;
        totalSupply = initialSupply;
        balanceOf[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);

        uint256 floor = minLimit();
        if (maxTxAmount_ < floor || maxWalletAmount_ < floor) revert LimitTooLow();
        maxTxAmount = maxTxAmount_;
        maxWalletAmount = maxWalletAmount_;
        limitsActive = true;
        isLimitExempt[msg.sender] = true;
    }

    /// @notice The smallest value either limit may be set to.
    function minLimit() public view returns (uint256) {
        return (totalSupply * MIN_LIMIT_BPS) / BPS_DENOMINATOR;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed < amount) revert InsufficientAllowance();
        if (allowed != type(uint256).max) {
            allowance[from][msg.sender] = allowed - amount;
        }
        _transfer(from, to, amount);
        return true;
    }

    function setLimitExempt(address account, bool exempt) external onlyOwner {
        isLimitExempt[account] = exempt;
        emit LimitExemptUpdated(account, exempt);
    }

    function setPool(address pool, bool isPool_) external onlyOwner {
        isPool[pool] = isPool_;
        emit PoolUpdated(pool, isPool_);
    }

    function setLimits(uint256 maxTxAmount_, uint256 maxWalletAmount_) external onlyOwner {
        if (!limitsActive) revert LimitsAlreadyRemoved();
        uint256 floor = minLimit();
        if (maxTxAmount_ < floor || maxWalletAmount_ < floor) revert LimitTooLow();
        maxTxAmount = maxTxAmount_;
        maxWalletAmount = maxWalletAmount_;
        emit LimitsUpdated(maxTxAmount_, maxWalletAmount_);
    }

    function removeLimits() external onlyOwner {
        if (!limitsActive) revert LimitsAlreadyRemoved();
        limitsActive = false;
        emit LimitsRemoved();
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        uint256 fromBalance = balanceOf[from];
        if (fromBalance < amount) revert InsufficientBalance();

        if (limitsActive && !isLimitExempt[from] && !isLimitExempt[to]) {
            if (amount > maxTxAmount) revert MaxTxExceeded(amount, maxTxAmount);
            if (!isPool[to]) {
                uint256 newBalance = balanceOf[to] + amount;
                if (newBalance > maxWalletAmount) revert MaxWalletExceeded(newBalance, maxWalletAmount);
            }
        }

        unchecked {
            balanceOf[from] = fromBalance - amount;
        }
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
    }
}
