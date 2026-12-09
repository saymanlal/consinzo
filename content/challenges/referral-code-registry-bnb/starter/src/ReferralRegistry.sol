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
        // TODO 1: Revert with ZeroAddress() if `referrer` is the zero address.
        // TODO 2: Revert with SelfReferral() if `referrer` is the caller.
        // TODO 3: Revert with AlreadySet() if the caller already has a referrer.
        // TODO 4: Store the referrer, increase referralCount[referrer] by one
        //         and emit ReferrerSet(msg.sender, referrer).
    }

    function hasReferrer(address user) external view returns (bool) {
        return referrerOf[user] != address(0);
    }
}
