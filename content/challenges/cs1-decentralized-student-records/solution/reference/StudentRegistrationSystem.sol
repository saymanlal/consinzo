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

    modifier onlyRegistrar() {
        require(msg.sender == registrar, "Not registrar");
        _;
    }

    function registerStudent(uint256 rollNo, address wallet, string calldata name, string calldata department) external onlyRegistrar {
        require(rollNo > 0 && wallet != address(0), "Invalid ID/wallet");
        require(bytes(name).length > 0 && bytes(department).length > 0, "Empty field");
        require(!byRoll[rollNo].exists && rollByWallet[wallet] == 0, "Duplicate");
        byRoll[rollNo] = Student({
            rollNo: rollNo,
            wallet: wallet,
            name: name,
            department: department,
            score: 0,
            exists: true
        });
        rollByWallet[wallet] = rollNo;
        studentCount += 1;
    }

    function updateScore(uint256 rollNo, uint256 newScore) external onlyRegistrar {
        require(byRoll[rollNo].exists && newScore <= 100, "Invalid score update");
        byRoll[rollNo].score = newScore;
    }

    function getStudent(uint256 rollNo) external view returns (Student memory) {
        require(byRoll[rollNo].exists, "Not found");
        return byRoll[rollNo];
    }
}
