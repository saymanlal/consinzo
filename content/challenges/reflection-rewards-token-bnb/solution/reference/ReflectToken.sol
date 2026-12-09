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

    uint256 private immutable _tTotal;
    uint256 private _rTotal;
    uint256 private _tFeeTotal;

    uint256 public immutable reflectionFeeBps;
    address public immutable owner;

    mapping(address => uint256) private _rOwned;
    mapping(address => uint256) private _tOwned;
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
    // BEP-20 surface
    // ---------------------------------------------------------------------

    function totalSupply() external view returns (uint256) {
        return _tTotal;
    }

    function balanceOf(address account) public view returns (uint256) {
        if (_isExcluded[account]) return _tOwned[account];
        return tokenFromReflection(_rOwned[account]);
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
        return _tFeeTotal;
    }

    function isExcludedFromReward(address account) external view returns (bool) {
        return _isExcluded[account];
    }

    /// @notice Converts an amount in reflected units into ordinary tokens at the current rate.
    function tokenFromReflection(uint256 rAmount) public view returns (uint256) {
        if (rAmount > _rTotal) revert AmountExceedsTotalReflections();
        return rAmount / _getRate();
    }

    // ---------------------------------------------------------------------
    // Reward exclusion
    // ---------------------------------------------------------------------

    function excludeFromReward(address account) external onlyOwner {
        if (_isExcluded[account]) revert AlreadyExcluded();
        if (_excluded.length >= MAX_EXCLUDED) revert TooManyExcluded();
        // Freeze the account's current token balance; it stops earning from now on.
        if (_rOwned[account] > 0) {
            _tOwned[account] = tokenFromReflection(_rOwned[account]);
        }
        _isExcluded[account] = true;
        _excluded.push(account);
    }

    function includeInReward(address account) external onlyOwner {
        if (!_isExcluded[account]) revert NotExcluded();
        // Rate computed while the account is still excluded.
        uint256 rate = _getRate();
        uint256 freshR = _tOwned[account] * rate;
        // The old reflected balance is stale (it was recorded at an older, higher rate).
        // Swap it for a fresh one and keep _rTotal equal to the sum of all _rOwned values,
        // so the account comes back with exactly its token balance and the rate is unchanged.
        _rTotal = _rTotal - _rOwned[account] + freshR;
        _rOwned[account] = freshR;
        _tOwned[account] = 0;
        _isExcluded[account] = false;

        uint256 len = _excluded.length;
        for (uint256 i = 0; i < len; i++) {
            if (_excluded[i] == account) {
                _excluded[i] = _excluded[len - 1];
                _excluded.pop();
                break;
            }
        }
    }

    // ---------------------------------------------------------------------
    // Internals
    // ---------------------------------------------------------------------

    function _transfer(address from, address to, uint256 tAmount) internal {
        if (from == address(0) || to == address(0)) revert ZeroAddress();
        if (tAmount == 0) revert ZeroAmount();
        if (balanceOf(from) < tAmount) revert InsufficientBalance();

        uint256 tFee = (tAmount * reflectionFeeBps) / BPS;
        uint256 tTransferAmount = tAmount - tFee;

        uint256 rate = _getRate();
        uint256 rAmount = tAmount * rate;
        uint256 rFee = tFee * rate;
        uint256 rTransferAmount = rAmount - rFee;

        if (_isExcluded[from]) {
            _tOwned[from] -= tAmount;
        }
        _rOwned[from] -= rAmount;

        if (_isExcluded[to]) {
            _tOwned[to] += tTransferAmount;
        }
        _rOwned[to] += rTransferAmount;

        // Burning reflected supply is what pays every non-excluded holder.
        _rTotal -= rFee;
        _tFeeTotal += tFee;

        emit Transfer(from, to, tTransferAmount);
    }

    function _getRate() private view returns (uint256) {
        (uint256 rSupply, uint256 tSupply) = _getCurrentSupply();
        return rSupply / tSupply;
    }

    /// @dev Supply held by accounts that still earn reflections, in both units.
    function _getCurrentSupply() private view returns (uint256, uint256) {
        uint256 rSupply = _rTotal;
        uint256 tSupply = _tTotal;
        uint256 len = _excluded.length;
        for (uint256 i = 0; i < len; i++) {
            address account = _excluded[i];
            if (_rOwned[account] > rSupply || _tOwned[account] > tSupply) {
                return (_rTotal, _tTotal);
            }
            rSupply -= _rOwned[account];
            tSupply -= _tOwned[account];
        }
        if (tSupply == 0 || rSupply < _rTotal / _tTotal) {
            return (_rTotal, _tTotal);
        }
        return (rSupply, tSupply);
    }
}
