// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title AllowanceToken
/// @notice A BEP-20 token. Balances and transfer are done; the allowance layer is yours.
contract AllowanceToken {
    string public constant name = "Consinzo Launch Token";
    string public constant symbol = "CLT";
    uint8 public constant decimals = 18;

    uint256 public immutable totalSupply;

    mapping(address => uint256) private _balances;
    /// @dev owner => spender => remaining allowance
    mapping(address => mapping(address => uint256)) private _allowances;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    error ZeroAddress();
    error InsufficientBalance(uint256 available, uint256 needed);
    error InsufficientAllowance();

    constructor(uint256 initialSupply) {
        totalSupply = initialSupply;
        _balances[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }

    function balanceOf(address account) external view returns (uint256) {
        return _balances[account];
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    // ---------------------------------------------------------------
    // Allowance layer
    // ---------------------------------------------------------------

    function approve(address spender, uint256 amount) external returns (bool) {
        // TODO: set the caller's allowance for `spender` to exactly `amount` (overwrite, do not add)
        // TODO: emit Approval(msg.sender, spender, amount) and return true
        return false;
    }

    function allowance(address owner, address spender) external view returns (uint256) {
        // TODO: return how much `spender` may still spend from `owner`
        return 0;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        // TODO: read the allowance `from` gave to msg.sender
        // TODO: unless it is type(uint256).max:
        //         - revert with InsufficientAllowance() if it is smaller than `amount`
        //         - store the reduced allowance
        // TODO: move the tokens with _transfer(from, to, amount) and return true
        return false;
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        uint256 available = _balances[from];
        if (available < amount) revert InsufficientBalance(available, amount);
        unchecked {
            _balances[from] = available - amount;
        }
        _balances[to] += amount;
        emit Transfer(from, to, amount);
    }
}
