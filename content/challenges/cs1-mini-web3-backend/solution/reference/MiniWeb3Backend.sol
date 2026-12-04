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

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    function setPaused(bool _paused) external onlyAdmin {
        paused = _paused;
    }

    function join(string calldata handle) external payable {
        require(!paused, "Paused");
        require(bytes(handle).length > 0, "Empty handle");
        require(msg.value >= membershipFee, "Low fee");
        require(!members[msg.sender].active, "Already member");
        members[msg.sender] = Member({ handle: handle, joinedAt: block.timestamp, active: true });
        treasuryBalance += msg.value;
    }

    function withdrawTreasury(address payable to, uint256 amount) external onlyAdmin {
        require(to != address(0) && amount > 0 && amount <= treasuryBalance, "Invalid withdrawal");
        treasuryBalance -= amount;
        (bool ok, ) = to.call{value: amount}("");
        require(ok, "ETH transfer failed");
    }
}
