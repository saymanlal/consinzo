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
        if (msg.sender != issuer) revert NotIssuer();
        if (to == address(0)) revert ZeroAddress();
        balanceOf[to] += amount;
        totalPoints += amount;
    }

    /// @notice Move `amount` of the caller's points to `to`.
    function transfer(address to, uint256 amount) external {
        if (to == address(0)) revert ZeroAddress();
        uint256 fromBalance = balanceOf[msg.sender];
        if (fromBalance < amount) revert InsufficientPoints();
        unchecked {
            // Cannot underflow: checked against fromBalance above.
            balanceOf[msg.sender] = fromBalance - amount;
        }
        balanceOf[to] += amount;
    }
}
