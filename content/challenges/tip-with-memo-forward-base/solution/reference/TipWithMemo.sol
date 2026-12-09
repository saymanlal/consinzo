// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TipWithMemo
/// @notice Forward ETH tips straight to creators on Base and log a message for social indexers.
contract TipWithMemo {
    mapping(address => uint256) public receivedBy;

    event Tipped(address indexed from, address indexed creator, uint256 amount, string memo);

    error ZeroTip();
    error InvalidCreator();
    error TransferFailed();

    /// @notice Tip `creator` with the ETH sent in this call and attach `memo`.
    function tip(address payable creator, string calldata memo) external payable {
        // Checks
        if (msg.value == 0) revert ZeroTip();
        if (creator == address(0)) revert InvalidCreator();

        // Effects
        receivedBy[creator] += msg.value;
        emit Tipped(msg.sender, creator, msg.value, memo);

        // Interaction
        (bool ok, ) = creator.call{value: msg.value}("");
        if (!ok) revert TransferFailed();
    }
}
