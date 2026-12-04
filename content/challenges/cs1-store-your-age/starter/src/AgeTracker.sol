// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AgeTracker {
    uint256 private age;

    constructor(uint256 initialAge) {
        // TODO: validate 1..150 and initialize age
    }

    function setAge(uint256 newAge) external {
        // TODO: validate 1..150 and update age
        revert("NOT_IMPLEMENTED");
    }

    function celebrateBirthday() external {
        // TODO: increment age by 1
        revert("NOT_IMPLEMENTED");
    }

    function getAge() external view returns (uint256) {
        return 0;
    }
}
