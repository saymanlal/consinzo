// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DonationManager {
    struct Cause {
        address payable beneficiary;
        string title;
        uint256 balance;
        uint256 totalDonated;
        bool active;
    }

    uint256 public nextCauseId = 1;
    mapping(uint256 => Cause) public causes;
    mapping(uint256 => mapping(address => uint256)) public donorTotals;

    function createCause(address payable beneficiary, string calldata title) external returns (uint256 causeId) {
        // TODO: validate non-zero beneficiary & title
        revert("NOT_IMPLEMENTED");
    }

    function donate(uint256 causeId) external payable {
        // TODO: validate active cause and msg.value > 0
        revert("NOT_IMPLEMENTED");
    }

    function withdrawCause(uint256 causeId) external {
        // TODO: beneficiary only, send accumulated balance safely
        revert("NOT_IMPLEMENTED");
    }
}
