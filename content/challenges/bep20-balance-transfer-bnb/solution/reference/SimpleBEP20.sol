// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title SimpleBEP20
/// @notice The smallest useful BEP-20 token: balances and transfer.
contract SimpleBEP20 {
    string public constant name = "Consinzo Game Coin";
    string public constant symbol = "CGC";
    uint8 public constant decimals = 18;

    uint256 public immutable totalSupply;

    mapping(address => uint256) private _balances;

    event Transfer(address indexed from, address indexed to, uint256 value);

    error ZeroAddress();
    error InsufficientBalance(uint256 available, uint256 needed);

    constructor(uint256 initialSupply) {
        totalSupply = initialSupply;
        _balances[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }

    function balanceOf(address account) external view returns (uint256) {
        return _balances[account];
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        if (to == address(0)) revert ZeroAddress();

        uint256 available = _balances[msg.sender];
        if (available < amount) revert InsufficientBalance(available, amount);

        unchecked {
            // Safe: available >= amount was checked above.
            _balances[msg.sender] = available - amount;
        }
        // Read `to` from storage after the write so a self-transfer nets to zero.
        _balances[to] += amount;

        emit Transfer(msg.sender, to, amount);
        return true;
    }
}
