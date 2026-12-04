// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MiniWeb3Backend {
    struct Member {
        string handle;
        uint256 joinedAt;
        bool active;
    }

    address public admin;
    uint256 public membershipFee;
    bool public paused;
    uint256 public treasuryBalance;
    mapping(address => Member) public members;

    constructor(uint256 _membershipFee) {
        admin = msg.sender;
        membershipFee = _membershipFee;
    }

    function setPaused(bool _paused) external {
        // TODO: admin only
        revert("NOT_IMPLEMENTED");
    }

    function join(string calldata handle) external payable {
        // TODO: require !paused, non-empty handle, msg.value >= membershipFee, !active
        revert("NOT_IMPLEMENTED");
    }

    function withdrawTreasury(address payable to, uint256 amount) external {
        // TODO: admin only, non-zero to, amount <= treasuryBalance, debit before call
        revert("NOT_IMPLEMENTED");
    }
}
