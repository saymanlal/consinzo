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
        // TODO: Record the deployer as the owner.
    }

    /// @notice Change the platform fee. Only the owner may call this.
    function setFeeBps(uint256 newFeeBps) external {
        // TODO: Revert with NotOwner() if the caller is not the owner.
        // TODO: Revert with FeeTooHigh() if newFeeBps is above MAX_FEE_BPS.
        // TODO: Store the new fee.
    }

    /// @notice The fee the app keeps from a tip of `amount` wei.
    function feeFor(uint256 amount) external view returns (uint256) {
        // TODO: Return amount * feeBps / BPS_DENOMINATOR.
        amount;
        return 0;
    }
}
