// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice A tip jar a Base creator can share with fans.
contract TipTotal {
    uint256 public totalTips;
    mapping(address => uint256) public tippedBy;

    function tip() external payable {
        // TODO: add msg.value to totalTips
        // TODO: add msg.value to tippedBy[msg.sender]
    }

    function balance() external view returns (uint256) {
        // TODO: return the ETH held by this contract
        return 0;
    }
}
