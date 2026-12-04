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
        // TODO: launch new campaign
        revert("NOT_IMPLEMENTED");
    }

    function pledge(uint256 id) external payable {
        // TODO: pledge while block.timestamp < deadline
        revert("NOT_IMPLEMENTED");
    }

    function claim(uint256 id) external {
        // TODO: creator claim if ended & goal met & !claimed
        revert("NOT_IMPLEMENTED");
    }

    function refund(uint256 id) external {
        // TODO: backer refund if ended & pledged < goal
        revert("NOT_IMPLEMENTED");
    }
}
