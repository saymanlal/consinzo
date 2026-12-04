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
        require(beneficiary != address(0) && bytes(title).length > 0, "Invalid cause");
        causeId = nextCauseId++;
        causes[causeId] = Cause({
            beneficiary: beneficiary,
            title: title,
            balance: 0,
            totalDonated: 0,
            active: true
        });
    }

    function donate(uint256 causeId) external payable {
        Cause storage c = causes[causeId];
        require(c.active && msg.value > 0, "Invalid donation");
        c.balance += msg.value;
        c.totalDonated += msg.value;
        donorTotals[causeId][msg.sender] += msg.value;
    }

    function withdrawCause(uint256 causeId) external {
        Cause storage c = causes[causeId];
        require(c.active && msg.sender == c.beneficiary, "Not beneficiary");
        uint256 amount = c.balance;
        require(amount > 0, "Zero balance");
        c.balance = 0;
        (bool ok, ) = c.beneficiary.call{value: amount}("");
        require(ok, "Payout failed");
    }
}
