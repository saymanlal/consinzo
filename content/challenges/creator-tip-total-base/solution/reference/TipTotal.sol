// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice A tip jar a Base creator can share with fans.
contract TipTotal {
    uint256 public totalTips;
    mapping(address => uint256) public tippedBy;

    function tip() external payable {
        totalTips += msg.value;
        tippedBy[msg.sender] += msg.value;
    }

    function balance() external view returns (uint256) {
        return address(this).balance;
    }
}
