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
        // TODO: Revert with ZeroTip() if no ETH was sent.
        // TODO: Revert with InvalidCreator() if creator is the zero address.
        // TODO: Add msg.value to receivedBy[creator].
        // TODO: Emit Tipped(msg.sender, creator, msg.value, memo).
        // TODO: Forward msg.value to creator with a low-level call; revert with TransferFailed() if it fails.
        creator;
        memo;
    }
}
