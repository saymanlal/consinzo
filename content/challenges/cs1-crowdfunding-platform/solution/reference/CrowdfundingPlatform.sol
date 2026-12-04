// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CrowdfundingPlatform {
    struct Campaign {
        address payable creator;
        string title;
        uint256 goal;
        uint256 deadline;
        uint256 pledged;
        bool claimed;
    }

    uint256 public nextCampaignId = 1;
    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => mapping(address => uint256)) public contributions;

    function launch(string calldata title, uint256 goal, uint256 durationSeconds) external returns (uint256 id) {
        require(bytes(title).length > 0 && goal > 0 && durationSeconds > 0, "Invalid launch");
        id = nextCampaignId++;
        campaigns[id] = Campaign({
            creator: payable(msg.sender),
            title: title,
            goal: goal,
            deadline: block.timestamp + durationSeconds,
            pledged: 0,
            claimed: false
        });
    }

    function pledge(uint256 id) external payable {
        Campaign storage c = campaigns[id];
        require(c.creator != address(0), "No campaign");
        require(block.timestamp < c.deadline && msg.value > 0, "Invalid pledge");
        c.pledged += msg.value;
        contributions[id][msg.sender] += msg.value;
    }

    function claim(uint256 id) external {
        Campaign storage c = campaigns[id];
        require(msg.sender == c.creator, "Not creator");
        require(block.timestamp >= c.deadline && c.pledged >= c.goal && !c.claimed, "Cannot claim");
        c.claimed = true;
        (bool ok, ) = c.creator.call{value: c.pledged}("");
        require(ok, "Payout failed");
    }

    function refund(uint256 id) external {
        Campaign storage c = campaigns[id];
        require(c.creator != address(0), "No campaign");
        require(block.timestamp >= c.deadline && c.pledged < c.goal, "Refund unavailable");
        uint256 amt = contributions[id][msg.sender];
        require(amt > 0, "Zero pledge");
        contributions[id][msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: amt}("");
        require(ok, "Refund failed");
    }
}
