// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice One public status line per wallet, for an onchain social app on Base.
contract ProfileStatus {
    mapping(address => string) private statuses;

    function setStatus(string calldata newStatus) external {
        // TODO: save newStatus for the caller (msg.sender)
    }

    function statusOf(address user) external view returns (string memory) {
        // TODO: return the status saved for user
        return "";
    }
}
