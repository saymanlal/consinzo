// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ComplaintRegistry {
    enum Stage { Open, InReview, Resolved }

    struct Complaint {
        address citizen;
        string summary;
        Stage stage;
    }

    address public moderator;
    uint256 public nextId = 1;
    mapping(uint256 => Complaint) public complaints;

    constructor() {
        moderator = msg.sender;
    }

    function fileComplaint(string calldata summary) external returns (uint256 id) {
        require(bytes(summary).length > 0, "Empty summary");
        id = nextId++;
        complaints[id] = Complaint({ citizen: msg.sender, summary: summary, stage: Stage.Open });
    }

    function markInReview(uint256 id) external {
        require(msg.sender == moderator, "Not moderator");
        require(complaints[id].citizen != address(0) && complaints[id].stage == Stage.Open, "Must be Open");
        complaints[id].stage = Stage.InReview;
    }

    function resolveComplaint(uint256 id) external {
        require(msg.sender == moderator, "Not moderator");
        require(complaints[id].citizen != address(0) && complaints[id].stage == Stage.InReview, "Must be InReview");
        complaints[id].stage = Stage.Resolved;
    }
}
