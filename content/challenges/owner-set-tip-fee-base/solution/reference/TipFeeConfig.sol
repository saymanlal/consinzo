// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TipFeeConfig
/// @notice Admin settings for a tipping app on Base: who the owner is and what fee the app keeps.
contract TipFeeConfig {
    uint256 public constant MAX_FEE_BPS = 500; // 5%
    uint256 public constant BPS_DENOMINATOR = 10_000; // 100%

    address public owner;
    uint256 public feeBps;

    error NotOwner();
    error FeeTooHigh();

    constructor() {
        owner = msg.sender;
    }

    /// @notice Change the platform fee. Only the owner may call this.
    function setFeeBps(uint256 newFeeBps) external {
        if (msg.sender != owner) revert NotOwner();
        if (newFeeBps > MAX_FEE_BPS) revert FeeTooHigh();
        feeBps = newFeeBps;
    }

    /// @notice The fee the app keeps from a tip of `amount` wei.
    function feeFor(uint256 amount) external view returns (uint256) {
        return (amount * feeBps) / BPS_DENOMINATOR;
    }
}
