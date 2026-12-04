// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentRegistrationSystem {
    struct Student {
        uint256 rollNo;
        address wallet;
        string name;
        string department;
        uint256 score;
        bool exists;
    }

    address public registrar;
    uint256 public studentCount;
    mapping(uint256 => Student) private byRoll;
    mapping(address => uint256) public rollByWallet;

    constructor() {
        registrar = msg.sender;
    }

    function registerStudent(uint256 rollNo, address wallet, string calldata name, string calldata department) external {
        // TODO: registrar only; unique rollNo & wallet
        revert("NOT_IMPLEMENTED");
    }

    function updateScore(uint256 rollNo, uint256 newScore) external {
        // TODO: registrar only, newScore <= 100
        revert("NOT_IMPLEMENTED");
    }

    function getStudent(uint256 rollNo) external view returns (Student memory) {
        require(byRoll[rollNo].exists, "Not found");
        return byRoll[rollNo];
    }
}
