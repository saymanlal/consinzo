// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title CommunityPoints
/// @notice A minimal points ledger for a consumer app on Base.
contract CommunityPoints {
    address public issuer;
    uint256 public totalPoints;
    mapping(address => uint256) public balanceOf;

    error NotIssuer();
    error ZeroAddress();
    error InsufficientPoints();

    constructor() {
        issuer = msg.sender;
    }

    /// @notice Create `amount` new points for `to`. Only the issuer may call this.
    function award(address to, uint256 amount) external {
        // TODO: Revert with NotIssuer() if the caller is not the issuer.
        // TODO: Revert with ZeroAddress() if `to` is the zero address.
        // TODO: Add `amount` to the receiver's balance and to totalPoints.
    }

    /// @notice Move `amount` of the caller's points to `to`.
    function transfer(address to, uint256 amount) external {
        // TODO: Revert with ZeroAddress() if `to` is the zero address.
        // TODO: Revert with InsufficientPoints() if the caller has fewer than `amount` points.
        // TODO: Subtract from the caller, then add to `to`. totalPoints must not change.
    }
}
