// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title ReferralRegistry
/// @notice Records who invited whom, as used by many BNB Chain games and exchanges.
contract ReferralRegistry {
    error SelfReferral();
    error ZeroAddress();
    error AlreadySet();

    event ReferrerSet(address indexed user, address indexed referrer);

    /// @notice The address that invited `user` (zero if none yet).
    mapping(address => address) public referrerOf;

    /// @notice How many users named `referrer` as their inviter.
    mapping(address => uint256) public referralCount;

    function setReferrer(address referrer) external {
        if (referrer == address(0)) revert ZeroAddress();
        if (referrer == msg.sender) revert SelfReferral();
        if (referrerOf[msg.sender] != address(0)) revert AlreadySet();

        referrerOf[msg.sender] = referrer;
        referralCount[referrer] += 1;

        emit ReferrerSet(msg.sender, referrer);
    }

    function hasReferrer(address user) external view returns (bool) {
        return referrerOf[user] != address(0);
    }
}
