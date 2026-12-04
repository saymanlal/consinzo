// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StarterCrowdfund {
    address public immutable creator;
    uint256 public immutable goal;
    uint256 public immutable deadline;
    uint256 public totalRaised;
    bool public claimed;
    mapping(address => uint256) public pledges;

    constructor(uint256 _goal, uint256 durationSeconds) {
        require(_goal > 0 && durationSeconds > 0, "Invalid params");
        creator = msg.sender;
        goal = _goal;
        deadline = block.timestamp + durationSeconds;
    }

    function pledge() external payable {
        require(block.timestamp < deadline, "Ended");
        require(msg.value > 0, "Zero pledge");
        pledges[msg.sender] += msg.value;
        totalRaised += msg.value;
    }

    function claimFunds() external {
        require(msg.sender == creator, "Not creator");
        require(block.timestamp >= deadline, "Still active");
        require(totalRaised >= goal, "Goal not met");
        require(!claimed, "Already claimed");
        claimed = true;
        (bool ok, ) = payable(creator).call{value: totalRaised}("");
        require(ok, "Payout failed");
    }

    function refund() external {
        require(block.timestamp >= deadline, "Still active");
        require(totalRaised < goal, "Goal was met");
        uint256 amount = pledges[msg.sender];
        require(amount > 0, "Nothing pledged");
        pledges[msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        require(ok, "Refund failed");
    }
}
