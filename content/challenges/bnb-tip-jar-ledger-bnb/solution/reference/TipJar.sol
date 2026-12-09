// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TipJar
/// @notice Accepts small BNB tips and remembers who gave how much.
contract TipJar {
    error NoTip();

    mapping(address => uint256) public tipsOf;
    uint256 public totalTips;

    function tip() external payable {
        if (msg.value == 0) revert NoTip();
        tipsOf[msg.sender] += msg.value;
        totalTips += msg.value;
    }

    function jarBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
