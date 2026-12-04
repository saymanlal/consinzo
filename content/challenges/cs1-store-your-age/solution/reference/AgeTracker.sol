// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AgeTracker {
    uint256 private age;

    constructor(uint256 initialAge) {
        require(initialAge > 0 && initialAge <= 150, "Invalid age");
        age = initialAge;
    }

    function setAge(uint256 newAge) external {
        require(newAge > 0 && newAge <= 150, "Invalid age");
        age = newAge;
    }

    function celebrateBirthday() external {
        require(age < 150, "Max age");
        age += 1;
    }

    function getAge() external view returns (uint256) {
        return age;
    }
}
