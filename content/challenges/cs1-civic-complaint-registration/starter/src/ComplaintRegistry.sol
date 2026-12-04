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
        // TODO: require non-empty summary, store Open complaint
        revert("NOT_IMPLEMENTED");
    }

    function markInReview(uint256 id) external {
        // TODO: moderator only, must be Open
        revert("NOT_IMPLEMENTED");
    }

    function resolveComplaint(uint256 id) external {
        // TODO: moderator only, must be InReview
        revert("NOT_IMPLEMENTED");
    }
}
