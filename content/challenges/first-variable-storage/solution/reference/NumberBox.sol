// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract NumberBox {
    uint256 private storedValue;

    event NumberUpdated(uint256 newValue);

    constructor(uint256 initialValue) {
        storedValue = initialValue;
    }

    function getNumber() external view returns (uint256) {
        return storedValue;
    }

    function setNumber(uint256 nextValue) external {
        storedValue = nextValue;
        emit NumberUpdated(nextValue);
    }

    function clear() external {
        storedValue = 0;
        emit NumberUpdated(0);
    }
}
