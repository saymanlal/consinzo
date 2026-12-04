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
        // TODO: require block.timestamp < deadline and msg.value > 0
        revert("NOT_IMPLEMENTED");
    }

    function claimFunds() external {
        // TODO: creator only, deadline reached, totalRaised >= goal, not claimed
        revert("NOT_IMPLEMENTED");
    }

    function refund() external {
        // TODO: deadline reached, totalRaised < goal, zero pledge BEFORE send
        revert("NOT_IMPLEMENTED");
    }
}
