// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TipJar
/// @notice Accepts small BNB tips and remembers who gave how much.
contract TipJar {
    error NoTip();

    mapping(address => uint256) public tipsOf;
    uint256 public totalTips;

    function tip() external payable {
        // TODO: revert with NoTip() when no BNB was sent
        // TODO: add the tip to the sender's entry in tipsOf
        // TODO: add the tip to totalTips
    }

    function jarBalance() external view returns (uint256) {
        // TODO: return how much BNB this contract holds
        return 0;
    }
}
