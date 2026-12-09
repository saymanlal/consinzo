// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title ReflectToken
/// @notice A BEP-20 style token where a fee on every transfer is shared among all
///         holders without looping over them. Balances of normal holders are stored in
///         "reflected" units; burning reflected supply raises everyone's balance at once.
contract ReflectToken {
    string public constant name = "Reflect Token";
    string public constant symbol = "RFLX";
    uint8 public constant decimals = 18;

    uint256 private constant MAX = type(uint256).max;
    uint256 private constant BPS = 10_000;
    uint256 public constant MAX_FEE_BPS = 1_000;
    uint256 public constant MAX_EXCLUDED = 20;

    uint256 private immutable _tTotal;   // total supply in ordinary tokens
    uint256 private _rTotal;             // total supply in reflected units (shrinks with every fee)
    uint256 private _tFeeTotal;          // all fees ever taken, in ordinary tokens

    uint256 public immutable reflectionFeeBps;
    address public immutable owner;

    mapping(address => uint256) private _rOwned;  // balance in reflected units (every account)
    mapping(address => uint256) private _tOwned;  // plain token balance (excluded accounts only)
    mapping(address => bool) private _isExcluded;
    address[] private _excluded;
    mapping(address => mapping(address => uint256)) private _allowances;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    error NotOwner();
    error FeeTooHigh();
    error ZeroAddress();
    error ZeroAmount();
    error InsufficientBalance();
    error InsufficientAllowance();
    error AlreadyExcluded();
    error NotExcluded();
    error TooManyExcluded();
    error AmountExceedsTotalReflections();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(uint256 supply, uint256 feeBps) {
        if (supply == 0) revert ZeroAmount();
        if (feeBps > MAX_FEE_BPS) revert FeeTooHigh();
        _tTotal = supply;
        // Largest multiple of `supply` that fits in uint256, so the starting rate is exact.
        _rTotal = MAX - (MAX % supply);
        reflectionFeeBps = feeBps;
        owner = msg.sender;
        _rOwned[msg.sender] = _rTotal;
        emit Transfer(address(0), msg.sender, supply);
    }

    // ---------------------------------------------------------------------
    // BEP-20 surface (already complete)
    // ---------------------------------------------------------------------

    function totalSupply() external view returns (uint256) {
        return _tTotal;
    }

    function balanceOf(address account) public view returns (uint256) {
        // TODO: excluded accounts use their plain _tOwned balance.
        //       Everyone else: convert _rOwned[account] with tokenFromReflection.
        account;
        return 0;
    }

    function allowance(address holder, address spender) external view returns (uint256) {
        return _allowances[holder][spender];
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        if (spender == address(0)) revert ZeroAddress();
        _allowances[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 current = _allowances[from][msg.sender];
        if (current < amount) revert InsufficientAllowance();
        if (current != type(uint256).max) {
            _allowances[from][msg.sender] = current - amount;
        }
        _transfer(from, to, amount);
        return true;
    }

    // ---------------------------------------------------------------------
    // Reflection views
    // ---------------------------------------------------------------------

    function totalFees() external view returns (uint256) {
        // TODO: return the total of all fees taken so far (ordinary token units).
        return 0;
    }

    function isExcludedFromReward(address account) external view returns (bool) {
        return _isExcluded[account];
    }

    /// @notice Converts an amount in reflected units into ordinary tokens at the current rate.
    function tokenFromReflection(uint256 rAmount) public view returns (uint256) {
        // TODO: revert with AmountExceedsTotalReflections() if rAmount > _rTotal,
        //       otherwise divide by the current rate.
        rAmount;
        return 0;
    }

    // ---------------------------------------------------------------------
    // Reward exclusion
    // ---------------------------------------------------------------------

    function excludeFromReward(address account) external onlyOwner {
        // TODO:
        //  - revert AlreadyExcluded() if already excluded, TooManyExcluded() at MAX_EXCLUDED
        //  - freeze the current token balance into _tOwned[account]
        //  - mark the account excluded and add it to _excluded
        account;
    }

    function includeInReward(address account) external onlyOwner {
        // TODO:
        //  - revert NotExcluded() if the account is not excluded
        //  - give the account back exactly its _tOwned balance in reflected units at the
        //    current rate WITHOUT changing anybody else's balance (its old _rOwned is stale)
        //  - clear _tOwned, unmark it and remove it from _excluded
        account;
    }

    // ---------------------------------------------------------------------
    // Internals
    // ---------------------------------------------------------------------

    function _transfer(address from, address to, uint256 tAmount) internal {
        // TODO:
        //  1. reject zero addresses, a zero amount and amounts above balanceOf(from)
        //  2. tFee = tAmount * reflectionFeeBps / BPS, tTransferAmount = tAmount - tFee
        //  3. convert both to reflected units with the rate read BEFORE any change
        //  4. update _rOwned (and _tOwned for excluded sender / recipient)
        //  5. shrink _rTotal by the reflected fee and add tFee to _tFeeTotal
        //  6. emit Transfer(from, to, tTransferAmount)
        from;
        to;
        tAmount;
    }

    function _getRate() private view returns (uint256) {
        // TODO: reflected supply / token supply, both counted over non-excluded accounts only.
        return 1;
    }

    /// @dev Supply held by accounts that still earn reflections, in both units.
    function _getCurrentSupply() private view returns (uint256, uint256) {
        // TODO: start from (_rTotal, _tTotal) and subtract every excluded account's
        //       _rOwned and _tOwned. Fall back to (_rTotal, _tTotal) if the numbers stop
        //       making sense (an excluded value larger than what is left, tSupply == 0, or
        //       rSupply < _rTotal / _tTotal).
        return (_rTotal, _tTotal);
    }
}
