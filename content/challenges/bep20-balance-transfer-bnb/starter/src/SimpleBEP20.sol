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
        // TODO: give the whole initialSupply to the deployer (msg.sender)
        // TODO: emit Transfer from address(0) to the deployer
    }

    function balanceOf(address account) external view returns (uint256) {
        // TODO: return the balance stored for `account`
        return 0;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        // TODO: revert with ZeroAddress() if `to` is address(0)
        // TODO: revert with InsufficientBalance(available, amount) if the sender holds too little
        // TODO: move `amount` from msg.sender to `to`
        // TODO: emit Transfer(msg.sender, to, amount) and return true
        return false;
    }
}
