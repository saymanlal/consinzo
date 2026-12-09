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
        deposit();
    }

    function deposit() public payable {
        balanceOf[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        uint256 available = balanceOf[msg.sender];
        if (available < amount) revert InsufficientBalance(available, amount);

        // Effects before interactions: burn first, then pay out.
        unchecked {
            balanceOf[msg.sender] = available - amount;
        }

        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert BNBTransferFailed();

        emit Withdrawal(msg.sender, amount);
    }

    function totalSupply() external view returns (uint256) {
        return address(this).balance;
    }
}
