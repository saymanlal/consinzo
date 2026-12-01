// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract NumberBox {
    uint256 private storedValue;

    event NumberUpdated(uint256 newValue);

    constructor(uint256 initialValue) {
        // TODO: store initialValue in storedValue
    }

    function getNumber() external view returns (uint256) {
        // TODO: return storedValue
        return 0;
    }

    function setNumber(uint256 nextValue) external {
        // TODO: update storedValue and emit NumberUpdated(nextValue)
        revert("NOT_IMPLEMENTED");
    }

    function clear() external {
        // TODO: reset storedValue to 0 and emit NumberUpdated(0)
        revert("NOT_IMPLEMENTED");
    }
}
