// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title WBNB
/// @notice Wraps native BNB into a BEP-20 style balance, one to one.
contract WBNB {
    string public constant name = "Wrapped BNB";
    string public constant symbol = "WBNB";
    uint8 public constant decimals = 18;

    mapping(address => uint256) public balanceOf;

    event Deposit(address indexed account, uint256 amount);
    event Withdrawal(address indexed account, uint256 amount);

    error InsufficientBalance(uint256 available, uint256 needed);
    error BNBTransferFailed();

    receive() external payable {
        // TODO: treat plain BNB sent to the contract as a deposit
    }

    function deposit() public payable {
        // TODO: credit msg.sender with msg.value
        // TODO: emit Deposit(msg.sender, msg.value)
    }

    function withdraw(uint256 amount) external {
        // TODO: revert with InsufficientBalance(available, amount) if the caller holds too little
        // TODO: reduce the caller's balance BEFORE sending any BNB
        // TODO: send `amount` BNB to msg.sender with a low-level call
        //       and revert with BNBTransferFailed() if it fails
        // TODO: emit Withdrawal(msg.sender, amount)
    }

    function totalSupply() external view returns (uint256) {
        // TODO: every WBNB is backed by one BNB held by this contract
        return 0;
    }
}
